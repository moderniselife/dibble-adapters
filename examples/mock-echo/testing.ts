// For testing your own adapter offline: a context whose fetch answers from a table and records each request.
import type { AdapterContext } from "./types"

export type Seen = { method: string; url: string; headers: Record<string, string>; body: string }
export type Answer = Response | ((request: Seen) => Response | Promise<Response>)

/** `routes` is keyed by "METHOD url". A request with no route fails the test. */
export function mockContext(routes: Record<string, Answer>, context: Partial<AdapterContext> = {}) {
  const seen: Seen[] = []
  const logs: string[] = []
  const fetcher = async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init)
    const record: Seen = { method: request.method, url: request.url, headers: Object.fromEntries(request.headers), body: await request.text() }
    seen.push(record)
    const answer = routes[`${record.method} ${record.url}`]
    if (!answer) throw new Error(`no route for ${record.method} ${record.url}`)
    return typeof answer === "function" ? answer(record) : answer.clone()
  }
  return { context: { values: {}, key: "test-key", log: (m: string) => logs.push(m), ...context, fetch: fetcher as typeof fetch } satisfies AdapterContext, seen, logs }
}

/** A response body delivered in the given pieces, as a network might cut it. */
export const chunked = (...pieces: string[]) =>
  new Response(
    new ReadableStream({
      start(controller) {
        for (const piece of pieces) controller.enqueue(new TextEncoder().encode(piece))
        controller.close()
      },
    }),
  )
