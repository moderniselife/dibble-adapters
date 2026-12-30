import type { LanguageModelV3, LanguageModelV3CallOptions, LanguageModelV3Content, LanguageModelV3FinishReason, LanguageModelV3StreamPart } from "@ai-sdk/provider"
import { ROUTES, UPSTREAMS } from "./routes"
import type { AdapterContext, AdapterModule } from "./types"

// The adapter is the transport because failover needs what request() can't do: rename the model in the body and
// see the answer. It moves on only before an answer starts, so a reply is never half from one and half another.

/** The key for one upstream, from "primary=...,backup=...". A key is never sent to any other upstream. */
export const keyFor = (saved: string | undefined, upstream: string) =>
  saved
    ?.split(",")
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${upstream}=`))
    ?.slice(upstream.length + 1)

// An upstream that just failed is tried last for a while.
const failed = new Map<string, number>()
const COOL = 30_000
export const forget = () => failed.clear()

const content = (value: unknown) => (typeof value === "string" ? value : JSON.stringify(value ?? ""))

export function toBody(options: LanguageModelV3CallOptions, model: string) {
  const messages: Array<Record<string, unknown>> = []
  for (const m of options.prompt) {
    if (m.role === "system") messages.push({ role: "system", content: m.content })
    else if (m.role === "user") messages.push({ role: "user", content: m.content.map((p) => (p.type === "text" ? p.text : "[file left out]")).join("\n") })
    else {
      for (const p of m.content) if (p.type === "tool-result") messages.push({ role: "tool", tool_call_id: p.toolCallId, content: content("value" in p.output ? p.output.value : "denied") })
      if (m.role !== "assistant") continue
      const text = m.content.flatMap((p) => (p.type === "text" ? [p.text] : [])).join("")
      const calls = m.content.flatMap((p) => (p.type === "tool-call" ? [{ id: p.toolCallId, type: "function", function: { name: p.toolName, arguments: JSON.stringify(p.input) } }] : []))
      if (text || calls.length) messages.push({ role: "assistant", content: text || null, ...(calls.length ? { tool_calls: calls } : {}) })
    }
  }
  const tools = (options.tools ?? []).flatMap((t) => (t.type === "function" ? [{ type: "function", function: { name: t.name, description: t.description, parameters: t.inputSchema } }] : []))
  return {
    model,
    messages,
    ...(tools.length ? { tools, tool_choice: options.toolChoice?.type === "tool" ? { type: "function", function: { name: options.toolChoice.toolName } } : (options.toolChoice?.type ?? "auto") } : {}),
    max_tokens: options.maxOutputTokens,
    temperature: options.temperature,
    stream: true,
    stream_options: { include_usage: true },
  }
}

// Worth trying elsewhere: the upstream's trouble, not the request's.
const retryable = (status: number) => status === 401 || status === 403 || status === 404 || status === 408 || status === 429 || status >= 500

export async function route(context: AdapterContext, alias: string, options: LanguageModelV3CallOptions, headerMs = 30_000) {
  const known = ROUTES[alias]
  if (!known) throw new Error(`There is no route called "${alias}".`)
  const cooling = (u: string) => Date.now() - (failed.get(u) ?? 0) < COOL
  const targets = [...known.targets].sort((a, b) => Number(cooling(a.upstream)) - Number(cooling(b.upstream)))
  const problems: string[] = []
  for (const { upstream, model } of targets) {
    const key = keyFor(context.key, upstream)
    const waiting = new AbortController()
    const timer = setTimeout(() => waiting.abort(), headerMs)
    try {
      const response = await context.fetch(`${UPSTREAMS[upstream]}/chat/completions`, {
        method: "POST",
        redirect: "error",
        headers: { "content-type": "application/json", ...(key ? { authorization: `Bearer ${key}` } : {}) },
        body: JSON.stringify(toBody(options, model)),
        signal: options.abortSignal ? AbortSignal.any([options.abortSignal, waiting.signal]) : waiting.signal,
      })
      if (response.ok) {
        failed.delete(upstream)
        context.log(`${alias} answered by ${upstream}`)
        return response.body!
      }
      problems.push(`${upstream} answered ${response.status}`)
      if (!retryable(response.status)) break
    } catch (e) {
      if (options.abortSignal?.aborted) throw e
      problems.push(`${upstream} ${waiting.signal.aborted ? "didn't answer in time" : "couldn't be reached"}`)
    } finally {
      clearTimeout(timer)
    }
    failed.set(upstream, Date.now())
  }
  throw new Error(`No upstream answered: ${problems.join("; ")}.`)
}

async function* parts(body: ReadableStream<Uint8Array>): AsyncGenerator<LanguageModelV3StreamPart> {
  yield { type: "stream-start", warnings: [] }
  const decoder = new TextDecoder()
  const calls: Array<{ id: string; name: string; input: string }> = []
  let buffer = ""
  let text = false
  let reason: string | undefined
  let usage: { prompt_tokens?: number; completion_tokens?: number } = {}
  for await (const chunk of body as unknown as AsyncIterable<Uint8Array>) {
    buffer += decoder.decode(chunk, { stream: true })
    const lines = buffer.split("\n")
    buffer = lines.pop()!
    for (const line of lines) {
      const data = line.startsWith("data:") ? line.slice(5).trim() : ""
      if (!data || data === "[DONE]") continue
      const event = JSON.parse(data)
      if (event.error) throw new Error(event.error.message ?? "The upstream reported an error.")
      if (event.usage) usage = event.usage
      const choice = event.choices?.[0]
      if (choice?.finish_reason) reason = choice.finish_reason
      if (choice?.delta?.content) {
        if (!text) yield { type: "text-start", id: "text" }
        text = true
        yield { type: "text-delta", id: "text", delta: choice.delta.content }
      }
      for (const t of choice?.delta?.tool_calls ?? []) {
        let call = calls[t.index]
        if (!call) {
          call = calls[t.index] = { id: t.id ?? `call_${t.index}`, name: t.function?.name ?? "", input: "" }
          yield { type: "tool-input-start", id: call.id, toolName: call.name }
        }
        if (t.function?.arguments) {
          call.input += t.function.arguments
          yield { type: "tool-input-delta", id: call.id, delta: t.function.arguments }
        }
      }
    }
  }
  if (!reason) throw new Error("The answer stopped before it finished.")
  if (text) yield { type: "text-end", id: "text" }
  for (const call of calls.filter(Boolean)) {
    yield { type: "tool-input-end", id: call.id }
    yield { type: "tool-call", toolCallId: call.id, toolName: call.name, input: call.input || "{}" }
  }
  const unified: LanguageModelV3FinishReason["unified"] = reason === "tool_calls" ? "tool-calls" : reason === "length" ? "length" : reason === "content_filter" ? "content-filter" : "stop"
  yield {
    type: "finish",
    finishReason: { unified, raw: reason },
    usage: {
      inputTokens: { total: usage.prompt_tokens, noCache: usage.prompt_tokens, cacheRead: undefined, cacheWrite: undefined },
      outputTokens: { total: usage.completion_tokens, text: usage.completion_tokens, reasoning: undefined },
    },
  }
}

const streamOf = (source: AsyncGenerator<LanguageModelV3StreamPart>) =>
  new ReadableStream<LanguageModelV3StreamPart>({
    async pull(controller) {
      const next = await source.next()
      if (next.done) controller.close()
      else controller.enqueue(next.value)
    },
    async cancel() {
      await source.return(undefined)
    },
  })

function model(alias: string, context: AdapterContext): LanguageModelV3 {
  return {
    specificationVersion: "v3",
    provider: "example-router-fallback",
    modelId: alias,
    supportedUrls: {},
    async doStream(options) {
      return { stream: streamOf(parts(await route(context, alias, options))) }
    },
    async doGenerate(options) {
      const out: LanguageModelV3Content[] = []
      let text = ""
      for await (const part of parts(await route(context, alias, options))) {
        if (part.type === "text-delta") text += part.delta
        else if (part.type === "tool-call") out.push(part)
        else if (part.type === "finish") return { content: text ? [{ type: "text", text }, ...out] : out, finishReason: part.finishReason, usage: part.usage, warnings: [] }
      }
      throw new Error("The answer stopped before it finished.")
    },
  }
}

export default {
  listModels: () => Object.entries(ROUTES).map(([id, r]) => ({ id, context: r.context, tools: true })),
  // Nothing to prove without spending tokens: a bad key shows on the first chat, which names each upstream.
  testConnection: () => ({ ok: true }),
  createLanguageModel: model,
} satisfies AdapterModule
