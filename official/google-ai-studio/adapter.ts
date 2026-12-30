import type { AdapterModel, AdapterModule } from "./types"

// Chat is Gemini's OpenAI-compatible endpoint, which OpenCode calls itself. The list is read from Gemini's own
// GET /v1beta/models, which says each model's limits and what it can do.

type Found = { name: string; displayName?: string; inputTokenLimit?: number; outputTokenLimit?: number; supportedGenerationMethods?: string[]; thinking?: boolean }

// Models that answer generateContent but aren't for chat with an agent.
const NOT_CHAT = /embedding|image|tts|audio|live|robotics|computer-use/

export function toModel(m: Found): AdapterModel {
  const id = m.name.replace(/^models\//, "")
  return {
    id,
    name: m.displayName,
    context: m.inputTokenLimit,
    output: m.outputTokenLimit,
    // the list doesn't say: the Gemini models call tools, the open Gemma ones are left without
    tools: id.startsWith("gemini"),
    input: id.startsWith("gemini") ? ["text", "image"] : ["text"],
    reasoning: m.thinking === true,
  }
}

export default {
  async listModels(context) {
    const native = context.baseURL!.replace(/\/openai\/?$/, "")
    const models: AdapterModel[] = []
    let token = ""
    for (let page = 0; page < 20; page++) {
      const url = `${native}/models?pageSize=1000${token ? `&pageToken=${encodeURIComponent(token)}` : ""}`
      // the key goes in a header, not the address, so it stays out of logs
      const r = await context.fetch(url, { redirect: "error", headers: { "x-goog-api-key": context.key ?? "" } })
      if (r.status === 400 || r.status === 401 || r.status === 403) throw new Error("Google turned the key down. Check the key.")
      if (!r.ok) throw new Error(`Google's model list answered ${r.status}.`)
      const body = (await r.json()) as { models?: Found[]; nextPageToken?: string }
      models.push(...(body.models ?? []).filter((m) => m.supportedGenerationMethods?.includes("generateContent")).map(toModel).filter((m) => !NOT_CHAT.test(m.id)))
      if (!body.nextPageToken) break
      token = body.nextPageToken
    }
    return models
  },
} satisfies AdapterModule
