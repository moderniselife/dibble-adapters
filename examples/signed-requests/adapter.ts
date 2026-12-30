import type { AdapterModule } from "./types"

// A provider that speaks OpenAI's API but wants each request signed. OpenCode writes the request (the body is never
// passed to the adapter); this adds the signature headers and lists the models in the provider's own shape.

const sign = async (secret: string, text: string) => {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
  return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text))), (b) => b.toString(16).padStart(2, "0")).join("")
}

const signed = async (method: string, url: string, secret: string) => {
  const time = String(Math.floor(Date.now() / 1000))
  return { "x-timestamp": time, "x-signature": await sign(secret, `${method}\n${new URL(url).pathname}\n${time}`) }
}

export default {
  async listModels(context) {
    const url = `${context.baseURL}/models`
    const r = await context.fetch(url, { headers: await signed("GET", url, context.key ?? "") })
    if (!r.ok) throw new Error(`The model list answered ${r.status}.`)
    const body = (await r.json()) as { models: Array<{ name: string; window?: number }> }
    return body.models.map((m) => ({ id: m.name, context: m.window }))
  },
  async request(request, context) {
    return { headers: { ...request.headers, ...(await signed(request.method, request.url, context.key ?? "")) } }
  },
} satisfies AdapterModule
