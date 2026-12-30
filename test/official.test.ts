import { expect, test } from "bun:test"
import path from "node:path"
import { check, readFolder, remoteProblem, toAdapter } from "../scripts/lib.mjs"
import google from "../official/google-ai-studio/adapter"
import workers from "../official/workers-ai/adapter"
import { mockContext } from "../examples/mock-echo/testing"

const open = (id: string) => check(readFolder(path.join(import.meta.dir, "../official", id)), { bundled: false }).manifest

test("every official adapter opens, and the data ones pass the online index's rules", () => {
  for (const id of ["workers-ai", "google-ai-studio", "huggingface-endpoints", "runpod-serverless"]) {
    const manifest = open(id)
    expect(manifest.publisher).toBe("Mojo Layers")
    if (!manifest.entry) expect(remoteProblem(toAdapter({ ...manifest, logo: undefined }))).toBeUndefined()
  }
})

test("Workers AI: the account's model search, page by page, with capabilities", async () => {
  const BASE = "https://api.cloudflare.com/client/v4/accounts/abc/ai/v1"
  const page = (n: number) => `GET https://api.cloudflare.com/client/v4/accounts/abc/ai/models/search?task=Text%20Generation&per_page=100&page=${n}`
  const model = { name: "@cf/meta/llama", task: { name: "Text Generation" }, properties: [{ property_id: "context_window", value: "24000" }, { property_id: "function_calling", value: "true" }] }
  const { context, seen } = mockContext({ [page(1)]: Response.json({ result: Array(100).fill(model) }), [page(2)]: Response.json({ result: [{ name: "@cf/x/plain" }] }) }, { baseURL: BASE })
  const models = await workers.listModels(context)
  expect(models).toHaveLength(101)
  expect(models[0]).toMatchObject({ id: "@cf/meta/llama", name: "llama", context: 24000, tools: true })
  expect(models[100]).toMatchObject({ context: undefined, tools: false })
  expect(seen[0]!.headers.authorization).toBe("Bearer test-key")
  await expect(workers.listModels(mockContext({ [page(1)]: new Response("", { status: 403 }) }, { baseURL: BASE }).context)).rejects.toThrow("Workers AI Read")
})

test("Gemini: chat models with their limits, the key in a header only", async () => {
  const list = "GET https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000"
  const chat = (name: string, extra = {}) => ({ name: `models/${name}`, supportedGenerationMethods: ["generateContent"], ...extra })
  const { context, seen } = mockContext(
    {
      [list]: Response.json({ models: [chat("gemini-x", { inputTokenLimit: 1000, outputTokenLimit: 100, thinking: true }), chat("gemini-x-image")], nextPageToken: "n" }),
      [`${list}&pageToken=n`]: Response.json({ models: [chat("gemma-y"), { name: "models/gemini-embedding", supportedGenerationMethods: ["embedContent"] }] }),
    },
    { baseURL: "https://generativelanguage.googleapis.com/v1beta/openai" },
  )
  const models = await google.listModels(context)
  expect(models.map((m) => [m.id, m.tools])).toEqual([["gemini-x", true], ["gemma-y", false]])
  expect(models[0]).toMatchObject({ context: 1000, output: 100, reasoning: true })
  expect(seen.every((r) => r.headers["x-goog-api-key"] === "test-key" && !r.url.includes("test-key"))).toBe(true)
})
