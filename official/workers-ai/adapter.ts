import type { AdapterModel, AdapterModule } from "./types"

// Chat is Cloudflare's OpenAI-compatible endpoint, which OpenCode calls itself. The model list is Cloudflare's own
// (GET /accounts/{account}/ai/models/search), so this reads it.

type Found = { name: string; task?: { name?: string }; properties?: Array<{ property_id: string; value: unknown }> }

const PER_PAGE = 100

export function toModel(m: Found): AdapterModel {
  const property = (id: string) => m.properties?.find((p) => p.property_id === id)?.value
  const on = (id: string) => String(property(id)) === "true"
  const context = Number(property("context_window"))
  return {
    id: m.name,
    name: m.name.split("/").at(-1),
    context: context > 0 ? context : undefined,
    tools: on("function_calling"),
    input: on("vision") ? ["text", "image"] : ["text"],
    reasoning: on("reasoning"),
  }
}

export default {
  async listModels(context) {
    const search = `${context.baseURL!.replace(/\/v1$/, "")}/models/search`
    const models: AdapterModel[] = []
    for (let page = 1; page <= 20; page++) {
      const url = `${search}?task=${encodeURIComponent("Text Generation")}&per_page=${PER_PAGE}&page=${page}`
      const r = await context.fetch(url, { redirect: "error", headers: { authorization: `Bearer ${context.key}` } })
      if (r.status === 401 || r.status === 403) throw new Error("Cloudflare turned the token down. It needs Workers AI Read for this account.")
      if (!r.ok) throw new Error(`Cloudflare's model list answered ${r.status}. Check the account ID.`)
      const body = (await r.json()) as { result: Found[] }
      models.push(...body.result.filter((m) => !m.task?.name || m.task.name === "Text Generation").map(toModel))
      if (body.result.length < PER_PAGE) break
    }
    return models
  },
} satisfies AdapterModule
