import { expect, test } from "bun:test"
import { generateText, jsonSchema, stepCountIs, streamText, tool } from "ai"
import adapter from "../examples/custom-endpoint/adapter"
import { chunked, mockContext } from "../examples/mock-echo/testing"

const BASE = "https://api.example.com"
const URL_ = `POST ${BASE}/v2/models/m%2F1/generate`
const tools = { weather: tool({ description: "Weather", inputSchema: jsonSchema<{ city: string }>({ type: "object", properties: { city: { type: "string" } } }), execute: async ({ city }) => `sunny in ${city}` }) }

test("a tool call and its result go round through the provider's own shapes", async () => {
  let turn = 0
  const { context, seen } = mockContext(
    {
      [URL_]: () =>
        turn++ === 0
          ? // cut mid-line, as a network may
            chunked('{"chunk":{"parts":[{"kind":"call","call_id":"c1","func', 'tion":"weather","arguments":{"city":"Perth"}}]}}\n{"final":{"stop_reason":"calls","usage":{"prompt":9,"completion":3}}}\n')
          : chunked('{"chunk":{"parts":[{"kind":"text","text":"Sunny "}]}}\n{"chunk":{"parts":[{"kind":"text","text":"there."}]}}\n', '{"final":{"stop_reason":"done","usage":{"prompt":20,"completion":4}}}'),
    },
    { baseURL: BASE },
  )
  const result = streamText({ model: adapter.createLanguageModel("m/1", context), system: "Be brief.", prompt: "Weather in Perth?", tools, stopWhen: stepCountIs(3) })
  expect(await result.text).toBe("Sunny there.")
  const second = JSON.parse(seen[1]!.body)
  expect(second.instructions).toBe("Be brief.")
  expect(second.functions[0].name).toBe("weather")
  expect(second.turns.slice(1)).toEqual([
    { speaker: "bot", calls: [{ call_id: "c1", function: "weather", arguments: { city: "Perth" } }] },
    { speaker: "tool", call_id: "c1", function: "weather", result: "sunny in Perth" },
  ])
  expect(seen[0]!.headers.authorization).toBe("Bearer test-key")
})

test("a whole answer, the model list, and errors", async () => {
  const { context } = mockContext(
    {
      [URL_]: Response.json({ candidate: { parts: [{ kind: "text", text: "hi" }], stop_reason: "length" }, usage: { prompt: 2, completion: 1 } }),
      [`GET ${BASE}/v2/models`]: Response.json({ models: [{ slug: "m/1", max_input: 1000, supports: ["functions"] }] }),
      [`POST ${BASE}/v2/models/gone/generate`]: new Response("no such model", { status: 404 }),
    },
    { baseURL: BASE },
  )
  const result = await generateText({ model: adapter.createLanguageModel("m/1", context), prompt: "x" })
  expect([result.text, result.finishReason]).toEqual(["hi", "length"])
  expect(await adapter.listModels(context)).toMatchObject([{ id: "m/1", context: 1000, tools: true }])
  await expect(adapter.createLanguageModel("gone", context).doGenerate({ prompt: [] })).rejects.toThrow("404")
})

test("a stream cut off before the end is an error, not a short answer", async () => {
  const { context } = mockContext({ [URL_]: () => chunked('{"chunk":{"parts":[{"kind":"text","text":"half"}]}}\n') }, { baseURL: BASE })
  const { stream } = await adapter.createLanguageModel("m/1", context).doStream({ prompt: [] })
  await expect(Array.fromAsync(stream as unknown as AsyncIterable<unknown>)).rejects.toThrow("before it finished")
})
