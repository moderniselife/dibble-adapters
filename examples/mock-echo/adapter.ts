import type { LanguageModelV3, LanguageModelV3CallOptions, LanguageModelV3Content, LanguageModelV3StreamPart } from "@ai-sdk/provider"
import type { AdapterContext, AdapterModule } from "./types"

// Models that need no server. "echo" repeats you; `/tool name {"json":1}` makes it call a tool, and it then reports
// the result. "scripted" plays replies in order.

export type Reply = { text: string } | { tool: string; input?: unknown } | { error: string }

const last = (options: LanguageModelV3CallOptions) => options.prompt.at(-1)

export function echo(options: LanguageModelV3CallOptions): Reply {
  const message = last(options)
  if (message?.role === "tool") {
    const results = message.content.flatMap((p) => (p.type === "tool-result" ? [`${p.toolName}: ${"value" in p.output ? (typeof p.output.value === "string" ? p.output.value : JSON.stringify(p.output.value)) : "denied"}`] : []))
    return { text: `tool result: ${results.join("; ")}` }
  }
  const text = message?.role === "user" ? message.content.flatMap((p) => (p.type === "text" ? [p.text] : [])).join("\n") : ""
  const call = text.match(/^\/tool\s+(\S+)\s*([\s\S]*)$/)
  if (!call) return { text }
  if (!options.tools?.some((t) => t.name === call[1])) return { text: `there is no tool called ${call[1]}` }
  try {
    return { tool: call[1]!, input: JSON.parse(call[2]?.trim() || "{}") }
  } catch {
    return { error: "the tool's arguments aren't JSON" }
  }
}

/** A model that gives these replies in order (the last one again after that) and records what it was asked. */
export function createMockModel(replies: Reply[] | ((options: LanguageModelV3CallOptions) => Reply), modelID = "mock"): LanguageModelV3 & { calls: LanguageModelV3CallOptions[] } {
  const calls: LanguageModelV3CallOptions[] = []
  const answer = (options: LanguageModelV3CallOptions) => {
    calls.push(options)
    const reply = typeof replies === "function" ? replies(options) : (replies[Math.min(calls.length, replies.length) - 1] ?? { text: "" })
    if ("error" in reply) throw new Error(reply.error)
    const content: LanguageModelV3Content =
      "tool" in reply ? { type: "tool-call", toolCallId: `mock_${calls.length}_${Date.now().toString(36)}`, toolName: reply.tool, input: JSON.stringify(reply.input ?? {}) } : { type: "text", text: reply.text }
    const size = (v: unknown) => Math.ceil(JSON.stringify(v).length / 4)
    const usage = {
      inputTokens: { total: size(options.prompt), noCache: size(options.prompt), cacheRead: undefined, cacheWrite: undefined },
      outputTokens: { total: size(content), text: size(content), reasoning: undefined },
    }
    const finishReason = { unified: content.type === "tool-call" ? ("tool-calls" as const) : ("stop" as const), raw: undefined }
    return { content, usage, finishReason }
  }
  return {
    specificationVersion: "v3",
    provider: "mock",
    modelId: modelID,
    supportedUrls: {},
    calls,
    async doGenerate(options) {
      const a = answer(options)
      return { content: [a.content], finishReason: a.finishReason, usage: a.usage, warnings: [] }
    },
    async doStream(options) {
      const a = answer(options)
      const parts: LanguageModelV3StreamPart[] = [{ type: "stream-start", warnings: [] }]
      if (a.content.type === "text") {
        parts.push({ type: "text-start", id: "text" })
        // a word at a time, so streaming is exercised
        for (const word of a.content.text.match(/\S+\s*|\s+/g) ?? []) parts.push({ type: "text-delta", id: "text", delta: word })
        parts.push({ type: "text-end", id: "text" })
      } else if (a.content.type === "tool-call") {
        const { toolCallId: id, toolName, input } = a.content
        parts.push({ type: "tool-input-start", id, toolName }, { type: "tool-input-delta", id, delta: input }, { type: "tool-input-end", id }, a.content)
      }
      parts.push({ type: "finish", finishReason: a.finishReason, usage: a.usage })
      return {
        stream: new ReadableStream<LanguageModelV3StreamPart>({
          start(controller) {
            for (const part of parts) controller.enqueue(part)
            controller.close()
          },
        }),
      }
    },
  }
}

const scripts = new Map<string, LanguageModelV3>()

function scripted(context: AdapterContext) {
  const source = context.values.script || '[{"text":"Set a script in the provider\'s settings."}]'
  let model = scripts.get(source)
  if (!model) {
    const replies = JSON.parse(source) as Reply[]
    if (!Array.isArray(replies) || !replies.length) throw new Error("The script is a JSON list of replies.")
    scripts.set(source, (model = createMockModel(replies, "scripted")))
  }
  return model
}

export default {
  listModels: () => [
    { id: "echo", context: 200_000, tools: true },
    { id: "scripted", context: 200_000, tools: true },
  ],
  testConnection: () => ({ ok: true }),
  createLanguageModel: (modelID, context) => (modelID === "scripted" ? scripted(context) : createMockModel(echo, modelID)),
} satisfies AdapterModule
