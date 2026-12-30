import type { AdapterContext, AdapterModel, AdapterModule } from "./types"

// Chat is OpenAI's API, but the list of models is the provider's own: paged, with its own field names, and mixed
// with models that don't chat.

type Entry = {
  model_id: string
  title?: string
  task: string
  limits?: { context_tokens?: number; completion_tokens?: number }
  features?: string[]
  price?: { input_per_1m?: number; output_per_1m?: number }
  retired?: boolean
}
type Page = { items: Entry[]; next_page_token?: string | null }

export function toModel(e: Entry): AdapterModel {
  const has = (f: string) => e.features?.includes(f) ?? false
  return {
    id: e.model_id,
    name: e.title,
    context: e.limits?.context_tokens,
    output: e.limits?.completion_tokens,
    tools: has("tool_calling"),
    input: has("vision") ? ["text", "image"] : ["text"],
    reasoning: has("reasoning"),
    cost: e.price?.input_per_1m === undefined || e.price.output_per_1m === undefined ? undefined : { input: e.price.input_per_1m, output: e.price.output_per_1m },
  }
}

export const TTL = 5 * 60_000
// A catalogue that never ends is a bug: stop rather than loop.
const MAX_PAGES = 50
const cache = new Map<string, { at: number; models: AdapterModel[] }>()
export const clearCache = () => cache.clear()

async function fetchAll(context: AdapterContext) {
  const models: AdapterModel[] = []
  const seen = new Set<string>()
  let token: string | undefined
  for (let page = 0; page < MAX_PAGES; page++) {
    const url = new URL(`${context.baseURL}/catalogue`)
    url.searchParams.set("page_size", "100")
    if (token) url.searchParams.set("page_token", token)
    const r = await context.fetch(url.toString(), { redirect: "error", headers: { authorization: `Bearer ${context.key}` } })
    if (!r.ok) throw Object.assign(new Error(`The model catalogue answered ${r.status}.`), { status: r.status })
    const body = (await r.json()) as Page
    models.push(...body.items.filter((e) => e.task === "chat" && !e.retired).map(toModel))
    token = body.next_page_token ?? undefined
    if (!token) return models
    if (seen.has(token)) throw new Error("The model catalogue repeats its pages.")
    seen.add(token)
  }
  throw new Error("The model catalogue has too many pages.")
}

export async function discover(context: AdapterContext, now = Date.now()) {
  // per address and key: another account may see other models
  const id = `${context.baseURL}\n${context.key}`
  const kept = cache.get(id)
  if (kept && now - kept.at < TTL) return kept.models
  try {
    const models = await fetchAll(context)
    cache.set(id, { at: now, models })
    return models
  } catch (e) {
    const status = (e as { status?: number }).status
    // a turned-down key must be reported; anything else can be ridden out on the last list
    if (!kept || status === 401 || status === 403) throw e
    context.log(`using the last model list: ${(e as Error).message}`)
    return kept.models
  }
}

export default {
  listModels: (context) => discover(context),
} satisfies AdapterModule
