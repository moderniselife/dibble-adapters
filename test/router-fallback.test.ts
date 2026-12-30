import { beforeEach, expect, test } from "bun:test"
import { generateText, jsonSchema, streamText, tool } from "ai"
import adapter, { forget, keyFor } from "../examples/router-fallback/adapter"
import { chunked, mockContext } from "../examples/mock-echo/testing"

const primary = "POST https://api.primary.example/v1/chat/completions"
const backup = "POST https://api.backup.example/v1/chat/completions"
const sse = (...events: object[]) => () => chunked(...events.map((e) => `data: ${JSON.stringify(e)}\n\n`), "data: [DONE]\n\n")
const hello = sse({ choices: [{ delta: { content: "hello" } }] }, { choices: [{ delta: {}, finish_reason: "stop" }], usage: { prompt_tokens: 1, completion_tokens: 1 } })
const keys = { key: "primary=one, backup=two" }
beforeEach(forget)

test("fails over, renames the model, and sends each upstream only its own key", async () => {
  const { context, seen } = mockContext({ [primary]: new Response("", { status: 503 }), [backup]: hello }, keys)
  expect((await generateText({ model: adapter.createLanguageModel("smart", context), prompt: "hi" })).text).toBe("hello")
  expect(seen.map((r) => [r.headers.authorization, JSON.parse(r.body).model])).toEqual([["Bearer one", "big-model"], ["Bearer two", "vendor/big-model"]])
  // the one that failed is tried last for a while
  await generateText({ model: adapter.createLanguageModel("smart", context), prompt: "hi" })
  expect(seen[2]!.url).toContain("backup")
  expect(keyFor("primary=one", "backup")).toBeUndefined()
})

test("a bad request isn't sent elsewhere; when all fail, each is named", async () => {
  const bad = mockContext({ [primary]: new Response("", { status: 400 }), [backup]: hello }, keys)
  await expect(adapter.createLanguageModel("smart", bad.context).doGenerate({ prompt: [] })).rejects.toThrow("primary answered 400")
  expect(bad.seen).toHaveLength(1)
  const down = mockContext({ [primary]: new Response("", { status: 429 }), [backup]: () => Promise.reject(new TypeError("refused")) }, keys)
  await expect(adapter.createLanguageModel("smart", down.context).doGenerate({ prompt: [] })).rejects.toThrow("primary answered 429; backup couldn't be reached")
})

test("tool calls arriving in pieces", async () => {
  const { context } = mockContext(
    {
      [primary]: sse(
        { choices: [{ delta: { tool_calls: [{ index: 0, id: "t1", function: { name: "read", arguments: '{"pa' } }] } }] },
        { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: 'th":"a"}' } }] }, finish_reason: "tool_calls" }] },
      ),
    },
    keys,
  )
  const result = streamText({ model: adapter.createLanguageModel("smart", context), prompt: "x", tools: { read: tool({ inputSchema: jsonSchema<{ path: string }>({ type: "object" }) }) } })
  expect((await result.toolCalls)[0]).toMatchObject({ toolName: "read", input: { path: "a" } })
})
