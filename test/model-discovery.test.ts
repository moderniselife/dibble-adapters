import { beforeEach, expect, test } from "bun:test"
import { clearCache, discover, TTL } from "../examples/model-discovery/adapter"
import { mockContext } from "../examples/mock-echo/testing"

const BASE = "https://api.example.com/v1"
const first = `GET ${BASE}/catalogue?page_size=100`
beforeEach(clearCache)

const pages = {
  [first]: Response.json({
    items: [
      { model_id: "a", title: "A", task: "chat", limits: { context_tokens: 9000, completion_tokens: 900 }, features: ["tool_calling", "vision", "reasoning"], price: { input_per_1m: 1, output_per_1m: 2 } },
      { model_id: "e", task: "embedding" },
    ],
    next_page_token: "p2",
  }),
  [`${first}&page_token=p2`]: Response.json({ items: [{ model_id: "b", task: "chat" }, { model_id: "old", task: "chat", retired: true }] }),
}

test("every page, only chat models, the provider's fields mapped; cached for a while", async () => {
  const { context, seen } = mockContext(pages, { baseURL: BASE })
  const models = await discover(context, 0)
  expect(models.map((m) => m.id)).toEqual(["a", "b"])
  expect(models[0]).toEqual({ id: "a", name: "A", context: 9000, output: 900, tools: true, input: ["text", "image"], reasoning: true, cost: { input: 1, output: 2 } })
  await discover(context, TTL - 1)
  expect(seen).toHaveLength(2)
  await discover(context, TTL + 1)
  expect(seen).toHaveLength(4)
})

test("an outage falls back on the last list; a refused key does not; repeated pages stop", async () => {
  await discover(mockContext(pages, { baseURL: BASE }).context, 0)
  expect(await discover(mockContext({ [first]: new Response("", { status: 503 }) }, { baseURL: BASE }).context, TTL * 2)).toHaveLength(2)
  await expect(discover(mockContext({ [first]: new Response("", { status: 401 }) }, { baseURL: BASE }).context, TTL * 2)).rejects.toThrow("401")
  clearCache()
  const loop = Response.json({ items: [], next_page_token: "p2" })
  await expect(discover(mockContext({ [first]: loop, [`${first}&page_token=p2`]: loop }, { baseURL: BASE }).context)).rejects.toThrow("repeats")
})
