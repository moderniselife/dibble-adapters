import type { AdapterContext, AdapterModule } from "./types"

// Starts llama.cpp's llama-server (or anything with the same flags and GET /health) on demand. request() points
// each chat at a small relay in this process, which is how it knows when an answer has finished and the server is
// really idle.

type Server = { child?: ReturnType<typeof Bun.spawn>; ready?: Promise<void>; busy: number; timer?: ReturnType<typeof setTimeout>; relay?: ReturnType<typeof Bun.serve>; key: string }
const servers = new Map<string, Server>()

const settings = (context: AdapterContext) => {
  const port = Number(context.values.port || 8080)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("The port must be a number from 1 to 65535.")
  const idle = Number(context.values.idle || 10)
  return { program: context.values.program || "llama-server", model: context.values.model ?? "", port, idle: (idle > 0 ? idle : 10) * 60_000, origin: `http://127.0.0.1:${port}` }
}

const healthy = (context: AdapterContext, origin: string) =>
  context
    .fetch(`${origin}/health`, { signal: AbortSignal.timeout(2000) })
    .then((r) => r.ok)
    .catch(() => false)

const serverFor = (context: AdapterContext) => {
  const s = settings(context)
  const key = `${s.program}\n${s.model}\n${s.port}`
  let server = servers.get(key)
  if (!server) servers.set(key, (server = { busy: 0, key }))
  return server
}

/** Resolves when the server answers /health, starting it if need be. */
export function ensure(context: AdapterContext, waitMs = 120_000): Promise<void> {
  const s = settings(context)
  const server = serverFor(context)
  return (server.ready ??= (async () => {
    // Someone else's server on the port: use it, and leave it running.
    // (checked again next time, as it may go away)
    if (await healthy(context, s.origin)) return void (server.ready = undefined)
    if (!s.model) throw new Error("Give the model file to start the server with.")
    let failed: string | undefined
    let child: ReturnType<typeof Bun.spawn>
    try {
      // no shell: the values are arguments, not a command line. (Bun.spawn, as a packed adapter may not import
      // Node's child_process.)
      child = Bun.spawn([s.program, "--model", s.model, "--host", "127.0.0.1", "--port", String(s.port)], {
        stdin: "ignore",
        stdout: "ignore",
        stderr: "ignore",
        windowsHide: true,
      })
    } catch (e) {
      throw new Error(`The server didn't start: ${(e as Error).message}.`)
    }
    server.child = child
    void child.exited.then((code) => {
      failed = `it stopped (exit ${code})`
      if (server.child === child) {
        server.child = undefined
        server.ready = undefined
      }
    })
    for (const until = Date.now() + waitMs; Date.now() < until; ) {
      if (failed) throw new Error(`The server didn't start: ${failed}.`)
      if (await healthy(context, s.origin)) return idleLater(server, s.idle)
      await new Promise((r) => setTimeout(r, 250))
    }
    child.kill()
    throw new Error("The server didn't become ready in time.")
  })().catch((e) => {
    server.ready = undefined
    throw e
  }))
}

function idleLater(server: Server, ms: number) {
  clearTimeout(server.timer)
  if (server.busy || !server.child) return
  server.timer = setTimeout(() => stop(server), ms)
  server.timer.unref?.()
}

function stop(server: Server) {
  clearTimeout(server.timer)
  server.child?.kill()
  server.child = undefined
  server.ready = undefined
}

export function stopAll() {
  for (const server of servers.values()) {
    stop(server)
    server.relay?.stop(true)
  }
  servers.clear()
}
process.once("exit", stopAll)

function relayFor(context: AdapterContext, server: Server) {
  const s = settings(context)
  server.relay ??= Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    // long answers and slow first words are normal for a local model
    idleTimeout: 255,
    async fetch(request) {
      server.busy++
      clearTimeout(server.timer)
      let open = true
      const done = () => {
        if (!open) return
        open = false
        server.busy--
        idleLater(server, s.idle)
      }
      try {
        await ensure(context)
        const url = new URL(request.url)
        const response = await context.fetch(`${s.origin}${url.pathname}${url.search}`, {
          method: request.method,
          headers: request.headers,
          body: request.body ? await request.arrayBuffer() : undefined,
          signal: request.signal,
        })
        if (!response.body) {
          done()
          return response
        }
        const reader = response.body.getReader()
        return new Response(
          new ReadableStream({
            async pull(controller) {
              try {
                const { done: end, value } = await reader.read()
                if (!end) return controller.enqueue(value)
                controller.close()
                done()
              } catch (e) {
                controller.error(e)
                done()
              }
            },
            cancel() {
              done()
              return reader.cancel()
            },
          }),
          { status: response.status, headers: { "content-type": response.headers.get("content-type") ?? "application/json" } },
        )
      } catch (e) {
        done()
        return new Response((e as Error).message, { status: 503 })
      }
    },
  })
  return `http://127.0.0.1:${server.relay.port}`
}

export default {
  async testConnection(context) {
    try {
      // Dibble waits 20 seconds for this; a big model keeps loading after that, so add it again once it has.
      await ensure(context)
      return { ok: true }
    } catch (e) {
      return { ok: false, error: (e as Error).message }
    }
  },
  async listModels(context) {
    await ensure(context)
    const r = await context.fetch(`${settings(context).origin}/v1/models`)
    if (!r.ok) throw new Error(`The model list answered ${r.status}.`)
    const body = (await r.json()) as { data: Array<{ id: string }> }
    return body.data.map((m) => ({ id: m.id, tools: true }))
  },
  request(request, context) {
    // The relay starts the server if it has stopped, so nothing here waits on a model loading.
    const url = new URL(request.url)
    return { url: `${relayFor(context, serverFor(context))}${url.pathname}${url.search}` }
  },
} satisfies AdapterModule
