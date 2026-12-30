// What a code adapter's entry file exports (docs/provider-adapters.md). Types only, apart from defineAdapter, which
// hands back what it's given: a packed adapter needs nothing from Dibble at run time. `scaffold.ts` writes a copy of
// these types into a new project, so keep this file free of imports.

export type AdapterContext = {
  // The key saved for this provider, and no other provider's.
  key?: string
  // What the manifest's `fields` asked for.
  values: Record<string, string>
  // The provider's address: the manifest's, with its blanks filled, or what `baseURL()` returned.
  baseURL?: string
  fetch: typeof fetch
  log: (message: string) => void
  // Replaces this provider's saved key, sealed in the vault (a sign-in's new refresh token, say). No other
  // provider's, and only one that already has a key. `key` above is the new one from then on. Dibble 0.9.37 on.
  saveKey?: (key: string) => Promise<void>
}

export type AdapterModel = {
  id: string
  name?: string
  context?: number
  output?: number
  tools?: boolean
  input?: Array<"text" | "image" | "audio" | "video" | "pdf">
  reasoning?: boolean
  cost?: { input: number; output: number; cacheRead?: number; cacheWrite?: number }
}

export type AdapterRequest = { url: string; method: string; headers: Record<string, string> }

export type AdapterModule = {
  // The address, when the manifest can't say it (worked out from the fields, say).
  baseURL?: (context: AdapterContext) => string | Promise<string>
  // The models on offer. Without it, the manifest's `models` are used.
  listModels?: (context: AdapterContext) => AdapterModel[] | Promise<AdapterModel[]>
  // Proves the key works. Without it, listing the models does.
  testConnection?: (context: AdapterContext) => { ok: boolean; error?: string } | Promise<{ ok: boolean; error?: string }>
  // With a `protocol` in the manifest, OpenCode builds every request. This may change where it goes and its headers
  // (to sign it, say). The body is sent as OpenCode wrote it: it is not passed here.
  request?: (request: AdapterRequest, context: AdapterContext) => Promise<{ url?: string; headers?: Record<string, string> } | void> | { url?: string; headers?: Record<string, string> } | void
  // Without a `protocol`, the adapter is the transport: an AI SDK language model (LanguageModelV3) for one model.
  createLanguageModel?: (modelID: string, context: AdapterContext) => unknown
}

export const defineAdapter = <T extends AdapterModule>(adapter: T) => adapter
