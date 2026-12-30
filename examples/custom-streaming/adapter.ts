import type { LanguageModelV3, LanguageModelV3CallOptions, LanguageModelV3Content, LanguageModelV3FinishReason, LanguageModelV3StreamPart, LanguageModelV3Usage } from "@ai-sdk/provider"
import type { AdapterContext, AdapterModule } from "./types"

// A provider that answers only as a stream of server-sent events with names of its own:
//   job {id}   thought {t}   token {t}   call.open {ref,name}   call.args {ref,json}   call.close {ref}
//   usage {in,out}   done {why}   problem {message}
// Stopping an answer takes two things: stop reading, and tell the provider to stop the job (it keeps billing
// otherwise).

export type Event = { event: string; data: string }

/** Server-sent events from a byte stream: events end at a blank line, data may span several lines. */
export async function* events(body: ReadableStream<Uint8Array>): AsyncGenerator<Event> {
  const decoder = new TextDecoder()
  const reader = body.getReader()
  let buffer = ""
  try {
    while (true) {
      const { done, value } = await reader.read()
      buffer += done ? decoder.decode() + "\n\n" : decoder.decode(value, { stream: true })
      const blocks = buffer.split(/\r?\n\r?\n/)
      buffer = blocks.pop()!
      for (const block of blocks) {
        let event = "message"
        const data: string[] = []
        for (const line of block.split(/\r?\n/)) {
          if (line.startsWith("event:")) event = line.slice(6).trim()
          else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""))
        }
        if (data.length) yield { event, data: data.join("\n") }
      }
      if (done) return
    }
  } finally {
    reader.cancel().catch(() => undefined)
  }
}

export function toRequest(options: LanguageModelV3CallOptions, model: string) {
  return {
    model,
    conversation: options.prompt.flatMap((m): Array<Record<string, unknown>> => {
      if (m.role === "system") return [{ from: "rules", text: m.content }]
      return m.content.flatMap((p): Array<Record<string, unknown>> => {
        if (p.type === "text") return [{ from: m.role, text: p.text }]
        if (p.type === "tool-call") return [{ from: "assistant", call: { ref: p.toolCallId, name: p.toolName, args: p.input } }]
        if (p.type === "tool-result") return [{ from: "tool", ref: p.toolCallId, output: "value" in p.output ? p.output.value : "denied" }]
        return []
      })
    }),
    tools: (options.tools ?? []).flatMap((t) => (t.type === "function" ? [{ name: t.name, about: t.description, schema: t.inputSchema }] : [])),
    max_tokens: options.maxOutputTokens,
  }
}

const headers = (context: AdapterContext) => ({ "x-api-key": context.key ?? "", "content-type": "application/json" })

async function open(context: AdapterContext, model: string, options: LanguageModelV3CallOptions) {
  const response = await context.fetch(`${context.baseURL}/jobs`, {
    method: "POST",
    redirect: "error",
    headers: headers(context),
    body: JSON.stringify(toRequest(options, model)),
    signal: options.abortSignal,
  })
  if (!response.ok) throw new Error(`The provider answered ${response.status}.`)
  return response.body!
}

export function toStream(context: AdapterContext, body: ReadableStream<Uint8Array>, abort?: AbortSignal) {
  let job: string | undefined
  let finished = false
  let stopped = false
  const stop = () => {
    if (stopped || finished || !job) return
    stopped = true
    void context
      .fetch(`${context.baseURL}/jobs/${encodeURIComponent(job)}/cancel`, { method: "POST", redirect: "error", headers: headers(context), signal: AbortSignal.timeout(5000) })
      .catch((e: Error) => context.log(`couldn't cancel the job: ${e.message}`))
  }
  abort?.addEventListener("abort", stop, { once: true })

  async function* parts(): AsyncGenerator<LanguageModelV3StreamPart> {
    yield { type: "stream-start", warnings: [] }
    const calls = new Map<string, { name: string; input: string }>()
    let open: "text" | "reasoning" | undefined
    let usage: { in?: number; out?: number } = {}
    let n = 0
    function* switchTo(next: "text" | "reasoning" | undefined): Generator<LanguageModelV3StreamPart> {
      if (next === open) return
      if (open) yield { type: `${open}-end`, id: `${open}-${n}` }
      open = next
      if (next) yield { type: `${next}-start`, id: `${next}-${++n}` }
    }
    for await (const { event, data } of events(body)) {
      const d = JSON.parse(data) as Record<string, any>
      if (event === "job") {
        job = d.id
        if (abort?.aborted) stop()
      } else if (event === "thought" || event === "token") {
        yield* switchTo(event === "token" ? "text" : "reasoning")
        yield { type: `${open!}-delta`, id: `${open}-${n}`, delta: d.t }
      } else if (event === "call.open") {
        yield* switchTo(undefined)
        calls.set(d.ref, { name: d.name, input: "" })
        yield { type: "tool-input-start", id: d.ref, toolName: d.name }
      } else if (event === "call.args") {
        const call = calls.get(d.ref)
        if (!call) throw new Error("Arguments arrived for a call that was never opened.")
        call.input += d.json
        yield { type: "tool-input-delta", id: d.ref, delta: d.json }
      } else if (event === "call.close") {
        const call = calls.get(d.ref)
        if (!call) throw new Error("A call closed that was never opened.")
        yield { type: "tool-input-end", id: d.ref }
        yield { type: "tool-call", toolCallId: d.ref, toolName: call.name, input: call.input || "{}" }
      } else if (event === "usage") usage = d
      else if (event === "problem") throw new Error(d.message)
      else if (event === "done") {
        yield* switchTo(undefined)
        finished = true
        const unified: LanguageModelV3FinishReason["unified"] = d.why === "tool" ? "tool-calls" : d.why === "limit" ? "length" : "stop"
        const tokens: LanguageModelV3Usage = {
          inputTokens: { total: usage.in, noCache: usage.in, cacheRead: undefined, cacheWrite: undefined },
          outputTokens: { total: usage.out, text: usage.out, reasoning: undefined },
        }
        yield { type: "finish", finishReason: { unified, raw: d.why }, usage: tokens }
        return
      }
      // other events (keep-alives, new ones) are ignored
    }
    throw new Error("The answer stopped before it finished.")
  }

  const source = parts()
  return new ReadableStream<LanguageModelV3StreamPart>({
    async pull(controller) {
      const next = await source.next()
      if (next.done) controller.close()
      else controller.enqueue(next.value)
    },
    cancel() {
      stop()
      // closes the provider's connection; a read in progress ends with it
      source.return(undefined).catch(() => undefined)
    },
  })
}

function model(modelID: string, context: AdapterContext): LanguageModelV3 {
  return {
    specificationVersion: "v3",
    provider: "example-custom-streaming",
    modelId: modelID,
    supportedUrls: {},
    async doStream(options) {
      return { stream: toStream(context, await open(context, modelID, options), options.abortSignal) }
    },
    // The API only streams, so a whole answer is the stream collected.
    async doGenerate(options) {
      const content: LanguageModelV3Content[] = []
      let text = ""
      let reasoning = ""
      let finish: LanguageModelV3StreamPart | undefined
      for await (const part of toStream(context, await open(context, modelID, options), options.abortSignal) as unknown as AsyncIterable<LanguageModelV3StreamPart>) {
        if (part.type === "text-delta") text += part.delta
        else if (part.type === "reasoning-delta") reasoning += part.delta
        else if (part.type === "tool-call") content.push(part)
        else if (part.type === "finish") finish = part
      }
      if (finish?.type !== "finish") throw new Error("The answer stopped before it finished.")
      if (text) content.unshift({ type: "text", text })
      if (reasoning) content.unshift({ type: "reasoning", text: reasoning })
      return { content, finishReason: finish.finishReason, usage: finish.usage, warnings: [] }
    },
  }
}

export default {
  testConnection: async (context) => {
    const r = await context.fetch(`${context.baseURL}/account`, { headers: headers(context), redirect: "error" })
    return r.ok ? { ok: true } : { ok: false, error: `The provider answered ${r.status}.` }
  },
  createLanguageModel: model,
} satisfies AdapterModule
