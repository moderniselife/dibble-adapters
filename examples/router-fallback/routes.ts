// Which upstreams serve each model, in the order they are tried. Each speaks OpenAI's chat completions.
export const UPSTREAMS: Record<string, string> = {
  primary: "https://api.primary.example/v1",
  backup: "https://api.backup.example/v1",
}

export const ROUTES: Record<string, { context: number; targets: Array<{ upstream: string; model: string }> }> = {
  smart: { context: 128_000, targets: [{ upstream: "primary", model: "big-model" }, { upstream: "backup", model: "vendor/big-model" }] },
  fast: { context: 32_000, targets: [{ upstream: "backup", model: "vendor/small-model" }, { upstream: "primary", model: "small-model" }] },
}
