import { afterAll, expect, test } from "bun:test"
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import adapter, { ensure, stopAll } from "../examples/local-server/adapter"

// A stand-in for llama-server: the same flags, /health, /v1/models and a slow answer.
const work = mkdtempSync(path.join(tmpdir(), "local-server-"))
const program = path.join(work, "fake-llama-server")
writeFileSync(
  program,
  `#!${process.execPath}
const port = Number(process.argv[process.argv.indexOf("--port") + 1])
Bun.serve({ hostname: "127.0.0.1", port, async fetch(r) {
  const path = new URL(r.url).pathname
  if (path === "/health") return new Response("ok")
  if (path === "/v1/models") return Response.json({ data: [{ id: "local-1" }] })
  await Bun.sleep(600)
  return new Response("echo " + (await r.text()))
} })
`,
)
chmodSync(program, 0o755)
afterAll(() => {
  stopAll()
  rmSync(work, { recursive: true, force: true })
})

const freePort = () => {
  const s = Bun.serve({ port: 0, fetch: () => new Response() })
  const port = s.port!
  s.stop(true)
  return port
}
const port = freePort()
// idle after 0.005 minutes (300 ms)
const context = { values: { program, model: "m.gguf", port: String(port), idle: "0.005" }, fetch, log: () => {} }
const up = () => fetch(`http://127.0.0.1:${port}/health`).then(() => true, () => false)

test("starts on demand, stays up through a long answer, stops when idle, starts again", async () => {
  expect(await up()).toBe(false)
  expect(await adapter.listModels(context)).toEqual([{ id: "local-1", tools: true }])
  const chat = { url: `http://127.0.0.1:${port}/v1/chat/completions`, method: "POST", headers: {} }
  const { url } = adapter.request(chat, context)
  expect(new URL(url).port).not.toBe(String(port))
  // the answer takes twice the idle time
  expect(await (await fetch(url, { method: "POST", body: "hi" })).text()).toBe("echo hi")
  expect(await up()).toBe(true)
  await Bun.sleep(800)
  expect(await up()).toBe(false)
  expect(await (await fetch(url, { method: "POST", body: "again" })).text()).toBe("echo again")
}, 20_000)

test("a program that isn't there is said plainly", async () => {
  const missing = { ...context, values: { ...context.values, program: path.join(work, "nothing"), port: String(freePort()) } }
  await expect(ensure(missing)).rejects.toThrow("didn't start")
  expect((await adapter.testConnection(missing)).ok).toBe(false)
})
