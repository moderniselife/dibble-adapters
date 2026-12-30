import type { LanguageModelV3, LanguageModelV3CallOptions, LanguageModelV3FinishReason, LanguageModelV3StreamPart, LanguageModelV3Usage } from "@ai-sdk/provider"
import type { AdapterContext, AdapterModule } from "./types"

// An imaginary API that is nothing like OpenAI's (the README shows it). With no "protocol" in adapter.json, the
// adapter is the transport: it turns Dibble's prompt into the provider's request and the answer back into parts.

type Part = { kind: "text"; text: string } | { kind: "call"; call_id: string; function: string; arguments: unknown }
type Candidate = { parts?: Part[]; stop_reason?: "done" | "calls" | "length" }
type Usage = { prompt: number; completion: number }
type Turn =
  | { speaker: "human"; text: string }
  | { speaker: "bot"; text?: string; calls?: Array<{ call_id: string; function: string; arguments: unknown }> }
  | { speaker: "tool"; call_id: string; function: string; result: string }

const resultText = (output: { type: string; value?: unknown; reason?: string }) =>
  typeof output.value === "string" ? output.value : JSON.stringify(output.value ?? output.reason ?? "denied")

/** Dibble's prompt (an AI SDK prompt) as this provider's request body. */
export function toRequest(options: LanguageModelV3CallOptions, stream: boolean) {
  const instructions: string[] = []
  const turns: Turn[] = []
  for (const message of options.prompt) {
    if (message.role === "system") instructions.push(message.content)
    else if (message.role === "user")
      turns.push({ speaker: "human", text: message.content.map((p) => (p.type === "text" ? p.text : "[a file this API can't take]")).join("\n") })
    else {
      for (const p of message.content)
        if (p.type === "tool-result") turns.push({ speaker: "tool", call_id: p.toolCallId, function: p.toolName, result: resultText(p.output) })
      if (message.role !== "assistant") continue
      const text = message.content.flatMap((p) => (p.type === "text" ? [p.text] : [])).join("")
      const calls = message.content.flatMap((p) => (p.type === "tool-call" ? [{ call_id: p.toolCallId, function: p.toolName, arguments: p.input }] : []))
      if (text || calls.length) turns.push({ speaker: "bot", ...(text ? { text } : {}), ...(calls.length ? { calls } : {}) })
    }
  }
  const functions = options.toolChoice?.type === "none" ? [] : (options.tools ?? []).flatMap((t) => (t.type === "function" ? [{ name: t.name, summary: t.description, arguments_schema: t.inputSchema }] : []))
  return {
    instructions: instructions.join("\n\n"),
    turns,
    ...(functions.length ? { functions } : {}),
    limits: { max_tokens: options.maxOutputTokens, temperature: options.temperature, stop: options.stopSequences },
    stream,
  }
}

const finishOf = (reason: Candidate["stop_reason"]): LanguageModelV3FinishReason => ({
  unified: reason === "calls" ? "tool-calls" : reason === "length" ? "length" : reason === "done" ? "stop" : "other",
  raw: reason,
})

const usageOf = (u?: Usage): LanguageModelV3Usage => ({
  inputTokens: { total: u?.prompt, noCache: u?.prompt, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: u?.completion, text: u?.completion, reasoning: undefined },
})

async function send(context: AdapterContext, path: string, init: RequestInit) {
  const response = await context.fetch(`${context.baseURL}${path}`, {
    ...init,
    // never follow a redirect with the key
    redirect: "error",
    headers: { authorization: `Bearer ${context.key}`, "content-type": "application/json" },
  })
  if (!response.ok) throw new Error(`The provider answered ${response.status}: ${(await response.text()).slice(0, 300)}`)
  return response
}

/** Lines of a response body, however the network cuts it up. */
export async function* lines(body: ReadableStream<Uint8Array>) {
  const decoder = new TextDecoder()
  let rest = ""
  for await (const chunk of body as unknown as AsyncIterable<Uint8Array>) {
    rest += decoder.decode(chunk, { stream: true })
    const parts = rest.split("\n")
    rest = parts.pop()!
    yield* parts
  }
  rest += decoder.decode()
  if (rest) yield rest
}

// This provider streams one JSON object a line: {"chunk": {"parts": [...]}} and last {"final": {...}}.
async function* parts(body: ReadableStream<Uint8Array>): AsyncGenerator<LanguageModelV3StreamPart> {
  yield { type: "stream-start", warnings: [] }
  let text = false
  let finished = false
  for await (const line of lines(body)) {
    if (!line.trim()) continue
    const event = JSON.parse(line) as { chunk?: Candidate; final?: { stop_reason: Candidate["stop_reason"]; usage?: Usage }; error?: string }
    if (event.error) throw new Error(event.error)
    for (const part of event.chunk?.parts ?? []) {
      if (part.kind === "text") {
        if (!text) yield { type: "text-start", id: "text" }
        text = true
        yield { type: "text-delta", id: "text", delta: part.text }
      } else {
        const input = JSON.stringify(part.arguments ?? {})
        yield { type: "tool-input-start", id: part.call_id, toolName: part.function }
        yield { type: "tool-input-delta", id: part.call_id, delta: input }
        yield { type: "tool-input-end", id: part.call_id }
        yield { type: "tool-call", toolCallId: part.call_id, toolName: part.function, input }
      }
    }
    if (event.final) {
      if (text) yield { type: "text-end", id: "text" }
      finished = true
      yield { type: "finish", finishReason: finishOf(event.final.stop_reason), usage: usageOf(event.final.usage) }
    }
  }
  if (!finished) throw new Error("The answer stopped before it finished.")
}

export const streamOf = <T>(source: AsyncGenerator<T>) =>
  new ReadableStream<T>({
    async pull(controller) {
      const next = await source.next()
      if (next.done) controller.close()
      else controller.enqueue(next.value)
    },
    async cancel() {
      await source.return(undefined)
    },
  })

function model(modelID: string, context: AdapterContext): LanguageModelV3 {
  const path = `/v2/models/${encodeURIComponent(modelID)}/generate`
  return {
    specificationVersion: "v3",
    provider: "example-custom-endpoint",
    modelId: modelID,
    supportedUrls: {},
    async doGenerate(options) {
      const response = await send(context, path, { method: "POST", body: JSON.stringify(toRequest(options, false)), signal: options.abortSignal })
      const answer = (await response.json()) as { candidate: Candidate; usage?: Usage }
      return {
        content: (answer.candidate.parts ?? []).map((p) =>
          p.kind === "text" ? { type: "text" as const, text: p.text } : { type: "tool-call" as const, toolCallId: p.call_id, toolName: p.function, input: JSON.stringify(p.arguments ?? {}) },
        ),
        finishReason: finishOf(answer.candidate.stop_reason),
        usage: usageOf(answer.usage),
        warnings: [],
      }
    },
    async doStream(options) {
      const response = await send(context, path, { method: "POST", body: JSON.stringify(toRequest(options, true)), signal: options.abortSignal })
      return { stream: streamOf(parts(response.body!)) }
    },
  }
}

export default {
  async listModels(context) {
    const body = (await (await send(context, "/v2/models", {})).json()) as {
      models: Array<{ slug: string; label?: string; max_input?: number; max_output?: number; supports?: string[] }>
    }
    return body.models.map((m) => ({ id: m.slug, name: m.label, context: m.max_input, output: m.max_output, tools: m.supports?.includes("functions") ?? false }))
  },
  createLanguageModel: model,
} satisfies AdapterModule
