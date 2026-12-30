import { expect, test } from "bun:test"
import { createHmac } from "node:crypto"
import adapter from "../examples/signed-requests/adapter"
import { mockContext } from "../examples/mock-echo/testing"

const BASE = "https://api.example.com/v1"
const good = (h: Record<string, string>, method: string, path: string) =>
  h["x-signature"] === createHmac("sha256", "test-key").update(`${method}\n${path}\n${h["x-timestamp"]}`).digest("hex")

test("the model list and each chat request are signed", async () => {
  const { context, seen } = mockContext({ [`GET ${BASE}/models`]: Response.json({ models: [{ name: "m", window: 10 }] }) }, { baseURL: BASE })
  expect(await adapter.listModels(context)).toEqual([{ id: "m", context: 10 }])
  expect(good(seen[0]!.headers, "GET", "/v1/models")).toBe(true)
  const sent = await adapter.request({ url: `${BASE}/chat/completions`, method: "POST", headers: { accept: "a" } }, context)
  expect(good(sent.headers as Record<string, string>, "POST", "/v1/chat/completions")).toBe(true)
  expect(sent.headers).toMatchObject({ accept: "a" })
})
