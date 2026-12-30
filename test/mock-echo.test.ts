import { expect, test } from "bun:test"
import { generateText, jsonSchema, stepCountIs, streamText, tool } from "ai"
import adapter, { createMockModel } from "../examples/mock-echo/adapter"
import { mockContext } from "../examples/mock-echo/testing"

const read = tool({ inputSchema: jsonSchema<{ path: string }>({ type: "object" }), execute: async ({ path }) => `contents of ${path}` })

test("echo repeats, calls a tool on request and reports the result", async () => {
  const model = adapter.createLanguageModel("echo", mockContext({}).context)
  expect(await streamText({ model, prompt: "two  words" }).text).toBe("two  words")
  const result = await generateText({ model, prompt: '/tool read {"path":"a.txt"}', tools: { read }, stopWhen: stepCountIs(3) })
  expect(result.text).toBe("tool result: read: contents of a.txt")
  expect((await generateText({ model, prompt: "/tool nothing" })).text).toBe("there is no tool called nothing")
})

test("a script plays in order, and the mock records what it was asked", async () => {
  const context = mockContext({}, { values: { script: '[{"tool":"read","input":{"path":"b"}},{"text":"done"}]' } }).context
  const model = adapter.createLanguageModel("scripted", context)
  expect((await generateText({ model, prompt: "go", tools: { read }, stopWhen: stepCountIs(3) })).text).toBe("done")
  const mock = createMockModel([{ error: "overloaded" }])
  await expect(generateText({ model: mock, prompt: "x", maxRetries: 0 })).rejects.toThrow("overloaded")
  expect(mock.calls).toHaveLength(1)
})
