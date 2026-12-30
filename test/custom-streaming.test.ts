import { expect, test } from "bun:test"
import { generateText, jsonSchema, streamText, tool } from "ai"
import adapter from "../examples/custom-streaming/adapter"
import { chunked, mockContext } from "../examples/mock-echo/testing"

const BASE = "https://api.example.com"
const sse = (...events: Array<[string, object]>) => events.map(([e, d]) => `event: ${e}\r\ndata: ${JSON.stringify(d)}\r\n\r\n`).join("")
const answer = sse(
  ["job", { id: "j1" }],
  ["thought", { t: "hmm" }],
  ["token", { t: "Once " }],
  ["ping", {}],
  ["token", { t: "upon" }],
  ["call.open", { ref: "r1", name: "save" }],
  ["call.args", { ref: "r1", json: '{"na' }],
  ["call.args", { ref: "r1", json: 'me":"a"}' }],
  ["call.close", { ref: "r1" }],
  ["usage", { in: 5, out: 7 }],
  ["done", { why: "tool" }],
)

test("the provider's events become text, reasoning and a tool call, however the bytes are cut", async () => {
  const pieces = answer.match(/[\s\S]{1,7}/g)!
  const { context } = mockContext({ [`POST ${BASE}/jobs`]: () => chunked(...pieces) }, { baseURL: BASE })
  const result = await generateText({
    model: adapter.createLanguageModel("story-1", context),
    prompt: "Tell me",
    tools: { save: tool({ inputSchema: jsonSchema<{ name: string }>({ type: "object", properties: { name: { type: "string" } } }) }) },
  })
  expect(result.text).toBe("Once upon")
  expect(result.reasoningText).toBe("hmm")
  expect(result.toolCalls[0]).toMatchObject({ toolName: "save", input: { name: "a" } })
  expect(result.finishReason).toBe("tool-calls")
})

test("stopping a reply closes the stream and cancels the job", async () => {
  let closed = false
  const endless = () =>
    new Response(
      new ReadableStream({
        start: (c) => c.enqueue(new TextEncoder().encode(sse(["job", { id: "j2" }], ["token", { t: "a" }]))),
        cancel: () => void (closed = true),
      }),
    )
  const { context, seen } = mockContext({ [`POST ${BASE}/jobs`]: endless, [`POST ${BASE}/jobs/j2/cancel`]: new Response("ok") }, { baseURL: BASE })
  const { stream } = await adapter.createLanguageModel("story-1", context).doStream({ prompt: [] })
  const reader = stream.getReader()
  while ((await reader.read()).value?.type !== "text-delta") {}
  await reader.cancel()
  await Bun.sleep(20)
  expect(seen.filter((r) => r.url.endsWith("/jobs/j2/cancel"))).toHaveLength(1)
  expect(closed).toBe(true)
})

test("an abort signal cancels the job too, and a provider problem is an error", async () => {
  const stop = new AbortController()
  const { context, seen } = mockContext(
    { [`POST ${BASE}/jobs`]: () => chunked(sse(["job", { id: "j3" }], ["problem", { message: "out of capacity" }])), [`POST ${BASE}/jobs/j3/cancel`]: new Response("ok") },
    { baseURL: BASE },
  )
  stop.abort()
  const result = streamText({ model: adapter.createLanguageModel("story-1", context), prompt: "x", onError: () => {} })
  const errors: unknown[] = []
  try {
    for await (const part of result.fullStream) if (part.type === "error") errors.push(part.error)
  } catch (e) {
    errors.push(e)
  }
  expect(String(errors[0])).toContain("out of capacity")
  const aborted = await adapter.createLanguageModel("story-1", context).doStream({ prompt: [], abortSignal: stop.signal })
  await Array.fromAsync(aborted.stream as unknown as AsyncIterable<unknown>).catch(() => undefined)
  expect(seen.some((r) => r.url.endsWith("/jobs/j3/cancel"))).toBe(true)
})
