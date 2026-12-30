// Generated from Dibble's adapter checks (adapter-sdk/scripts/export-public.ts). Don't edit here.
// @bun
// ../wt-sdkfix/packages/dibble/models/src/adapters.ts
function codeEntryProblem(entry) {
  if (!isRecord(entry))
    return "it isn't an object";
  const extra = only(entry, ["id", "name", "description", "publisher", "version", "source", "digest", "logo", "icon", "words"]);
  if (extra)
    return `it has "${extra}", which a code entry can't`;
  if (!isText(entry.id, 48) || !/^[a-z0-9][a-z0-9-]*$/.test(entry.id))
    return "its id must be lower-case letters, numbers and dashes";
  if (!isText(entry.name, 60) || !isText(entry.description, 200) || !isText(entry.publisher, 80))
    return "it needs a name, a description and a publisher";
  if (!isText(entry.version, 40) || !/^\d+\.\d+\.\d+([.-][A-Za-z0-9.-]+)?$/.test(entry.version))
    return "its version must look like 1.0.0";
  if (!isText(entry.source, 300) || !/^(https:\/\/[^\s#]+\.dpa|https:\/\/[^\s#]+#[0-9a-f]{40}(:[A-Za-z0-9._/-]+)?|npm:(@[\w.-]+\/)?[\w.-]+@\d+\.\d+\.\d+[\w.-]*)$/.test(entry.source))
    return "its source must be a .dpa address, a git address at a commit, or npm:name@version";
  if (!isText(entry.digest, 60) || !/^sha256-[A-Za-z0-9+/]{43}=$/.test(entry.digest))
    return "it needs the package's sha256 digest";
  if (!isRecord(entry.logo) || only(entry.logo, ["mark", "color"]) || !isText(entry.logo.mark, 2) || !/^#[0-9a-fA-F]{6}$/.test(String(entry.logo.color)))
    return "its logo is two letters and a colour";
  if (entry.icon !== undefined && logoProblem(entry.icon))
    return logoProblem(entry.icon);
  if (entry.words !== undefined && !isText(entry.words))
    return "its search words aren't text";
  return;
}
var logo = (mark, color) => ({ mark, color });
var key = { kind: "key" };
var known = (id, name, mark, color, description, test, keyURL, protocol = "openai") => ({
  id,
  name,
  description,
  category: "api",
  logo: logo(mark, color),
  keyURL,
  protocol,
  auth: key,
  models: { kind: "catalogue", provider: id },
  test
});
var page = (id, name, category, mark, color, description, words) => ({
  id,
  name,
  description,
  category,
  logo: logo(mark, color),
  words,
  auth: { kind: "key", optional: true },
  models: { kind: "endpoint" },
  setup: { page: "connections", kind: id }
});
var gpu = (provider, name, mark, color) => ({
  id: `cloud-gpu-${provider}`,
  name,
  description: "A model on a GPU you rent, started on demand and stopped when idle.",
  category: "gpu",
  logo: logo(mark, color),
  words: "cloud gpu rent vllm sglang",
  auth: key,
  models: { kind: "endpoint" },
  setup: { page: "cloudgpu", provider }
});
var server = (id, name, mark, color, port) => ({
  id,
  name,
  description: `A ${name} server you or someone you trust runs.`,
  category: "local",
  logo: logo(mark, color),
  words: "self-hosted openai compatible",
  protocol: "openai",
  baseURL: "{address}",
  fields: [{ key: "address", label: "Address", placeholder: `http://127.0.0.1:${port}/v1`, default: `http://127.0.0.1:${port}/v1` }],
  auth: { kind: "key", optional: true },
  models: { kind: "endpoint", mapping: { context: "max_model_len" } }
});
var BUILTIN = [
  known("anthropic", "Anthropic", "An", "#c96442", "Claude through Anthropic's own API.", "https://api.anthropic.com/v1/models", "https://console.anthropic.com/settings/keys", "anthropic"),
  known("openai", "OpenAI", "Ai", "#10a37f", "GPT models through OpenAI's own API.", "https://api.openai.com/v1/models", "https://platform.openai.com/api-keys"),
  known("openrouter", "OpenRouter", "OR", "#6467f2", "Hundreds of models with one key.", "https://openrouter.ai/api/v1/key", "https://openrouter.ai/keys"),
  known("togetherai", "Together AI", "To", "#0f6fff", "Open models hosted by Together.", "https://api.together.xyz/v1/models", "https://api.together.ai/settings/api-keys"),
  known("fireworks-ai", "Fireworks", "Fw", "#6720ff", "Open models served fast.", "https://api.fireworks.ai/inference/v1/models", "https://fireworks.ai/account/api-keys"),
  known("groq", "Groq", "Gq", "#f55036", "Open models on Groq's own chips.", "https://api.groq.com/openai/v1/models", "https://console.groq.com/keys"),
  known("deepinfra", "DeepInfra", "DI", "#2a7de1", "Open models at low prices.", "https://api.deepinfra.com/v1/openai/models", "https://deepinfra.com/dash/api_keys"),
  known("deepseek", "DeepSeek", "DS", "#4d6bfe", "DeepSeek's own API.", "https://api.deepseek.com/models", "https://platform.deepseek.com/api_keys"),
  known("mistral", "Mistral", "Mi", "#fa520f", "Mistral's own API.", "https://api.mistral.ai/v1/models", "https://console.mistral.ai/api-keys"),
  known("xai", "xAI", "xA", "#555555", "Grok models through xAI's API.", "https://api.x.ai/v1/models", "https://console.x.ai"),
  known("cerebras", "Cerebras", "Ce", "#f15a29", "Open models on wafer-scale chips.", "https://api.cerebras.ai/v1/models", "https://cloud.cerebras.ai"),
  {
    id: "openai-compatible",
    name: "Any OpenAI-compatible API",
    description: "Any provider or proxy that speaks OpenAI's API: give its address and key.",
    category: "api",
    logo: logo("{}", "#64748b"),
    words: "custom generic other proxy litellm",
    protocol: "openai",
    baseURL: "{address}",
    fields: [{ key: "address", label: "Address", placeholder: "https://api.example.com/v1" }],
    auth: { kind: "key", optional: true },
    models: { kind: "endpoint" }
  },
  {
    id: "anthropic-compatible",
    name: "Any Anthropic-compatible API",
    description: "Any provider or proxy that speaks Anthropic's Messages API.",
    category: "api",
    logo: logo("{}", "#a16207"),
    words: "custom generic other proxy claude",
    protocol: "anthropic",
    baseURL: "{address}",
    fields: [{ key: "address", label: "Address", placeholder: "https://api.example.com/v1" }],
    auth: { kind: "key", optional: true },
    models: { kind: "endpoint" }
  },
  {
    id: "azure-openai",
    name: "Azure OpenAI",
    description: "Models deployed in your Azure OpenAI resource.",
    category: "cloud",
    logo: logo("Az", "#0078d4"),
    words: "microsoft foundry gpt",
    protocol: "openai",
    baseURL: "https://{resource}.openai.azure.com/openai/v1",
    fields: [{ key: "resource", label: "Resource name", placeholder: "my-resource" }],
    auth: { kind: "header", header: "api-key" },
    models: { kind: "typed" },
    test: "/models"
  },
  server("vllm", "vLLM", "vL", "#7c3aed", 8000),
  server("sglang", "SGLang", "SG", "#0d9488", 30000),
  page("bonsai", "Onrig (Bonsai gateway)", "local", "On", "#16a34a", "Your own gateway, on your computer or a friend's.", "bonsai onrig gateway local"),
  page("ollama", "Ollama", "local", "Ol", "#444444", "Models you run with Ollama.", "local"),
  page("lmstudio", "LM Studio", "local", "LM", "#4338ca", "Models you run in LM Studio.", "local"),
  page("llamacpp", "llama.cpp", "local", "lc", "#b45309", "A llama-server you run yourself.", "local llama"),
  page("bedrock", "Amazon Bedrock", "cloud", "Br", "#ff9900", "Claude and other models in your AWS account.", "aws amazon"),
  page("bedrock-mantle", "Bedrock Mantle", "cloud", "Mt", "#ff9900", "Claude on AWS through the Messages API.", "aws amazon"),
  page("vertex", "Vertex AI", "cloud", "Vx", "#4285f4", "Claude and Gemini in your Google Cloud project.", "google gcp gemini"),
  page("foundry", "Azure AI Foundry", "cloud", "Fo", "#0078d4", "Claude in your Azure AI Foundry resource.", "azure microsoft claude"),
  page("gateway", "Organisation gateway", "gateway", "Gw", "#475569", "Your organisation's gateway, with its own sign-in.", "litellm portkey oauth oidc sso"),
  page("opencode", "OpenCode Zen", "api", "Ze", "#111827", "OpenCode's hosted models. Free ones without a key.", "free opencode"),
  page("opencode-go", "OpenCode Go", "api", "Go", "#111827", "OpenCode's monthly plan for open coding models.", "opencode"),
  gpu("runpod", "Runpod (cloud GPU)", "Rp", "#673ab7"),
  gpu("vast", "Vast.ai (cloud GPU)", "Va", "#2563eb"),
  gpu("packet", "Packet.ai (cloud GPU)", "Pk", "#0891b2")
];
var ALLOWED = ["icon", "id", "name", "description", "category", "logo", "words", "keyURL", "protocol", "baseURL", "fields", "auth", "models", "defaults", "headers", "compatibility", "test"];
var COMPATIBILITY = ["reasoningField", "requireReasoning", "replayReasoning", "maxImages", "imagesLatestStepOnly", "maxTokensField", "requireFinishReason", "requireAssistantAfterTool", "supportsPromptCacheKey", "streamUsage", "cacheFormat", "requireSignature"];
var BANNED_HEADER = /^(authorization|proxy-.*|host|cookie|set-cookie|content-.*|x-api-key|connection|transfer-encoding|upgrade|te|trailer|keep-alive|expect|forwarded|x-forwarded-.*)$/i;
var isText = (v, max = 200) => typeof v === "string" && v.length > 0 && v.length <= max && !/[\u0000-\u001f\u007f]/.test(v);
var isRecord = (v) => !!v && typeof v === "object" && !Array.isArray(v);
var only = (v, keys) => Object.keys(v).find((k) => !keys.includes(k));
function addressProblem(url) {
  if (!isText(url, 300) || !url.startsWith("https://"))
    return "its address must start with https://";
  const host = url.slice("https://".length).split("/")[0];
  if (!/^[A-Za-z0-9.{}-]+(:\d+)?$/.test(host))
    return "its host isn't a plain host name";
  const labels = host.replace(/:\d+$/, "").split(".");
  if (labels.length < 2 || labels.slice(-2).some((l) => !/^[A-Za-z0-9-]+$/.test(l)))
    return "its domain must be written out";
  if (/^\d+$/.test(labels.at(-1)) || labels.at(-1) === "local" || labels.at(-1) === "localhost")
    return "it must be a public host name";
  if (url.includes("..") || /[?#@\\\s]/.test(url))
    return "its address has characters an address shouldn't";
  return;
}
var pathProblem = (p) => isText(p, 200) && /^\/(?![/\\])[A-Za-z0-9._~/-]*$/.test(p) && !p.includes("..") ? undefined : "a path must be a plain path under the address";
var numbers = (v, keys) => keys.every((k) => v[k] === undefined || typeof v[k] === "number" && v[k] >= 0);
function logoProblem(svg) {
  if (typeof svg !== "string" || svg.length > 32 * 1024)
    return "the logo is over 32 KB";
  if (!/^\s*(<\?xml[^>]*\?>\s*)?(<!--[\s\S]*?-->\s*)*<svg[\s>]/.test(svg))
    return "the logo isn't an SVG";
  if (/<\s*(script|foreignObject|iframe|object|embed|image|a|animate|set|style)\b|<!DOCTYPE|<!ENTITY|\son[a-z]+\s*=|javascript:|data:|@import|&#/i.test(svg))
    return "the logo has something a picture shouldn't (a script, a link, a style or an outside file)";
  if (/(href\s*=\s*["'](?!#)|url\(\s*["']?(?!#))/i.test(svg))
    return "the logo loads something from outside itself";
  return;
}
function remoteProblem(entry) {
  if (!isRecord(entry))
    return "it isn't an object";
  const extra = only(entry, ALLOWED);
  if (extra)
    return `it has "${extra}", which an online adapter can't`;
  if (!isText(entry.id, 48) || !/^[a-z0-9][a-z0-9-]*$/.test(entry.id))
    return "its id must be lower-case letters, numbers and dashes";
  if (!isText(entry.name, 60) || !isText(entry.description, 200))
    return "it needs a name and a description";
  if (!["api", "cloud", "gateway"].includes(entry.category))
    return "its category must be api, cloud or gateway";
  if (!isRecord(entry.logo) || only(entry.logo, ["mark", "color"]) || !isText(entry.logo.mark, 2) || !/^#[0-9a-fA-F]{6}$/.test(String(entry.logo.color)))
    return "its logo is two letters and a colour";
  if (entry.icon !== undefined && logoProblem(entry.icon))
    return logoProblem(entry.icon);
  if (entry.words !== undefined && !isText(entry.words))
    return "its search words aren't text";
  if (entry.keyURL !== undefined && addressProblem(String(entry.keyURL).split(/[?#]/)[0]))
    return "its key page must be an https address";
  if (entry.protocol !== "openai" && entry.protocol !== "anthropic")
    return "it must speak openai or anthropic";
  const address = addressProblem(entry.baseURL);
  if (address)
    return address;
  const fields = entry.fields ?? [];
  if (!Array.isArray(fields) || fields.length > 4)
    return "it asks for too much";
  for (const f of fields)
    if (!isRecord(f) || only(f, ["key", "label", "placeholder", "default", "optional"]) || !isText(f.key, 30) || !/^[a-zA-Z][a-zA-Z0-9]*$/.test(f.key) || !isText(f.label, 60))
      return "one of its fields isn't understood";
  const blanks = [...String(entry.baseURL).matchAll(/\{([^}]*)\}/g)].map((m) => m[1]);
  if (blanks.some((b) => !fields.some((f) => f.key === b)))
    return "its address has a blank no field fills";
  const auth = entry.auth;
  if (!isRecord(auth) || only(auth, ["kind", "header", "optional", "label"]) || !["key", "header", "none"].includes(auth.kind))
    return "its sign-in must be key, header or none";
  if (auth.kind === "header" && (!isText(auth.header, 60) || !/^[A-Za-z0-9-]+$/.test(auth.header) || /^(host|cookie|content-.*|proxy-.*|connection)$/i.test(auth.header)))
    return "its key header isn't allowed";
  const models = entry.models;
  if (!isRecord(models))
    return "it doesn't say how to list models";
  if (models.kind === "endpoint") {
    if (only(models, ["kind", "path", "mapping"]))
      return "its model list isn't understood";
    if (models.path !== undefined && pathProblem(models.path))
      return pathProblem(models.path);
    if (models.mapping !== undefined && (!isRecord(models.mapping) || only(models.mapping, ["list", "id", "name", "context", "output", "tools", "vision", "reasoning"]) || Object.values(models.mapping).some((v) => !isText(v, 80))))
      return "its mapping isn't understood";
  } else if (models.kind === "static") {
    if (only(models, ["kind", "list"]) || !Array.isArray(models.list) || !models.list.length || models.list.length > 500)
      return "its model list isn't understood";
    for (const m of models.list) {
      if (!isRecord(m) || only(m, ["id", "name", "context", "output", "tools", "input", "cost", "reasoning"]) || !isText(m.id, 200) || !numbers(m, ["context", "output"]))
        return "one of its models isn't understood";
      if (m.input !== undefined && (!Array.isArray(m.input) || m.input.some((i) => !["text", "image", "audio", "video", "pdf"].includes(i))))
        return "one of its models isn't understood";
      if (m.cost !== undefined && (!isRecord(m.cost) || only(m.cost, ["input", "output", "cacheRead", "cacheWrite"]) || !numbers(m.cost, ["input", "output", "cacheRead", "cacheWrite"])))
        return "one of its prices isn't understood";
    }
  } else if (models.kind !== "typed" || only(models, ["kind"]))
    return "it doesn't say how to list models";
  if (entry.defaults !== undefined && (!isRecord(entry.defaults) || only(entry.defaults, ["context", "output", "tools", "vision", "reasoning"]) || !numbers(entry.defaults, ["context", "output"])))
    return "its defaults aren't understood";
  if (entry.headers !== undefined) {
    if (!isRecord(entry.headers) || Object.keys(entry.headers).length > 6)
      return "its headers aren't understood";
    for (const [k, v] of Object.entries(entry.headers))
      if (!/^[A-Za-z0-9-]+$/.test(k) || BANNED_HEADER.test(k) || !isText(v))
        return `it can't set the header "${k}"`;
  }
  if (entry.compatibility !== undefined && (!isRecord(entry.compatibility) || only(entry.compatibility, COMPATIBILITY) || Object.values(entry.compatibility).some((v) => !["number", "boolean", "string"].includes(typeof v))))
    return "its compatibility settings aren't ones OpenCode has";
  if (entry.test !== undefined && pathProblem(entry.test))
    return "its test must be a path under its own address";
  return;
}
// ../wt-sdkfix/packages/dibble/models/src/index-file.ts
var MAX_INDEX_BYTES = 512 * 1024;
function parseIndex(bytes, lowest = 0) {
  let data;
  try {
    data = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return { error: "The list wasn't JSON." };
  }
  if (!Number.isInteger(data?.serial) || !Array.isArray(data.adapters))
    return { error: "The list isn't in a form Dibble reads." };
  if (data.serial < lowest)
    return { error: "The list is older than one already seen, so it wasn't used." };
  const taken = new Set(BUILTIN.map((b) => b.id));
  const skipped = [];
  const keep = (entries, check) => entries.flatMap((entry) => {
    const id = String(entry?.id);
    const problem = check(entry) ?? (taken.has(id) ? "that id is taken" : undefined);
    if (problem) {
      skipped.push(`${id}: ${problem}`);
      return [];
    }
    taken.add(id);
    return [entry];
  });
  const adapters = keep(data.adapters, remoteProblem);
  const code = keep(Array.isArray(data.code) ? data.code : [], codeEntryProblem);
  const listed = new Set([...adapters, ...code].map((e) => e.id));
  const official = (Array.isArray(data.official) ? data.official : []).filter((id) => typeof id === "string" && listed.has(id));
  return { serial: data.serial, adapters, code, official, skipped };
}
// ../wt-sdkfix/packages/dibble/adapter-sdk/src/manifest.ts
var KEYS = ["format", "id", "name", "description", "version", "publisher", "logo", "entry", "dibble", "permissions", "category", "words", "keyURL", "protocol", "baseURL", "fields", "auth", "models", "defaults", "headers", "compatibility", "test"];
var DATA = ["id", "name", "description", "category", "words", "keyURL", "protocol", "baseURL", "fields", "auth", "models", "defaults", "headers", "compatibility", "test"];
var text = (v, max) => typeof v === "string" && v.trim().length > 0 && v.length <= max && !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(v);
var insidePath = (p) => p.length > 0 && p.length <= 200 && /^[A-Za-z0-9_@+ .\/-]+$/.test(p) && p.split("/").every((part) => part !== "" && !part.startsWith(".") && !part.endsWith(".") && !part.endsWith(" ") && !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(part));
var parts = (v) => v.split(/[.-]/).slice(0, 3).map((n) => Number.parseInt(n, 10) || 0);
function supportsDibble(range, version) {
  const want = parts(range.replace(/^>=\s*/, ""));
  const have = parts(version);
  for (let i = 0;i < 3; i++)
    if ((have[i] ?? 0) !== (want[i] ?? 0))
      return (have[i] ?? 0) > (want[i] ?? 0);
  return true;
}
var markOf = (name) => {
  const words = name.replace(/[^A-Za-z0-9 ]+/g, " ").trim().split(/\s+/);
  return words.length > 1 ? words[0][0] + words[1][0] : (words[0] || "?").slice(0, 2);
};
function toAdapter(m) {
  return {
    ...Object.fromEntries(DATA.flatMap((k) => m[k] === undefined ? [] : [[k, m[k]]])),
    id: m.id,
    name: m.name,
    description: m.description,
    category: m.category ?? "api",
    logo: typeof m.logo === "object" ? m.logo : { mark: markOf(m.name), color: "#64748b" },
    auth: m.auth ?? { kind: "key", optional: true },
    models: m.models ?? { kind: "endpoint" }
  };
}
function manifestProblem(value, dibbleVersion) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return "adapter.json isn't an object";
  const m = value;
  const extra = Object.keys(m).find((k) => !KEYS.includes(k) && k !== "$schema");
  if (extra)
    return `adapter.json has "${extra}", which isn't part of the format`;
  if (m.format !== 1)
    return 'adapter.json needs "format": 1 (a newer format needs a newer Dibble)';
  if (typeof m.id !== "string" || !/^[a-z0-9][a-z0-9-]{0,47}$/.test(m.id))
    return "its id must be lower-case letters, numbers and dashes";
  if (!text(m.name, 60) || !text(m.description, 200))
    return "it needs a name and a description";
  if (typeof m.version !== "string" || !/^\d+\.\d+\.\d+([.-][A-Za-z0-9.-]+)?$/.test(m.version))
    return "its version must look like 1.0.0";
  if (!text(m.publisher, 80))
    return "it needs a publisher";
  if (typeof m.logo === "string" ? !insidePath(m.logo) || !m.logo.endsWith(".svg") : m.logo !== undefined && (!m.logo || typeof m.logo !== "object" || !text(m.logo.mark, 2) || !/^#[0-9a-fA-F]{6}$/.test(String(m.logo.color))))
    return "its logo is an .svg file in the package, or two letters and a colour";
  if (m.dibble !== undefined && (typeof m.dibble !== "string" || !/^>=\s*\d+\.\d+\.\d+$/.test(m.dibble)))
    return 'its "dibble" must look like ">=0.9.36"';
  if (m.dibble !== undefined && dibbleVersion && !supportsDibble(m.dibble, dibbleVersion))
    return `it needs Dibble ${String(m.dibble).replace(">=", "").trim()} or newer (this is ${dibbleVersion})`;
  if (m.permissions !== undefined && (!Array.isArray(m.permissions) || m.permissions.length > 12 || !m.permissions.every((p) => text(p, 120))))
    return "its permissions are up to 12 short lines";
  if (m.entry === undefined)
    return remoteProblem(toAdapter({ ...m, category: m.category ?? "api" }));
  if (typeof m.entry !== "string" || !insidePath(m.entry) || !/\.(js|mjs|ts)$/.test(m.entry))
    return "its entry must be a .js or .ts file inside the package";
  if (m.category !== undefined && !["api", "local", "cloud", "gateway"].includes(m.category))
    return "its category must be api, local, cloud or gateway";
  if (m.protocol !== undefined && m.protocol !== "openai" && m.protocol !== "anthropic")
    return "its protocol is openai or anthropic, or left out when the code is the transport";
  if (m.baseURL !== undefined && !text(m.baseURL, 300))
    return "its address isn't text";
  if (m.keyURL !== undefined && (!text(m.keyURL, 300) || !m.keyURL.startsWith("https://")))
    return "its key page must be an https address";
  const auth = m.auth;
  if (auth !== undefined && (!auth || !["key", "header", "none"].includes(auth.kind) || auth.kind === "header" && !/^[A-Za-z0-9-]{1,60}$/.test(String(auth.header))))
    return "its sign-in must be key, header (with a header name) or none";
  if (m.fields !== undefined && (!Array.isArray(m.fields) || m.fields.length > 6 || m.fields.some((f) => !f || !/^[a-zA-Z][a-zA-Z0-9]{0,29}$/.test(String(f.key)) || !text(f.label, 60))))
    return "one of its fields isn't understood";
  return;
}
// ../wt-sdkfix/packages/dibble/adapter-sdk/src/package.ts
import { createHash, createPrivateKey, createPublicKey, sign, verify } from "crypto";
import { lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "fs";
import { isBuiltin } from "module";
import path from "path";


import { createRequire } from "module";
var require2 = createRequire("/");
var Worker;
try {
  Worker = require2("worker_threads").Worker;
} catch (e) {}
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0, 0, 0, 0]);
var fdeb = new u8([0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 0, 0]);
var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var freb = function(eb, start) {
  var b = new u16(31);
  for (var i = 0;i < 31; ++i) {
    b[i] = start += 1 << eb[i - 1];
  }
  var r = new i32(b[30]);
  for (var i = 1;i < 30; ++i) {
    for (var j = b[i];j < b[i + 1]; ++j) {
      r[j] = j - b[i] << 5 | i;
    }
  }
  return { b, r };
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (i = 0;i < 32768; ++i) {
  x = (i & 43690) >> 1 | (i & 21845) << 1;
  x = (x & 52428) >> 2 | (x & 13107) << 2;
  x = (x & 61680) >> 4 | (x & 3855) << 4;
  rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var x;
var i;
var hMap = function(cd, mb, r) {
  var s = cd.length;
  var i = 0;
  var l = new u16(mb);
  for (;i < s; ++i) {
    if (cd[i])
      ++l[cd[i] - 1];
  }
  var le = new u16(mb);
  for (i = 1;i < mb; ++i) {
    le[i] = le[i - 1] + l[i - 1] << 1;
  }
  var co;
  if (r) {
    co = new u16(1 << mb);
    var rvb = 15 - mb;
    for (i = 0;i < s; ++i) {
      if (cd[i]) {
        var sv = i << 4 | cd[i];
        var r_1 = mb - cd[i];
        var v = le[cd[i] - 1]++ << r_1;
        for (var m = v | (1 << r_1) - 1;v <= m; ++v) {
          co[rev[v] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u16(s);
    for (i = 0;i < s; ++i) {
      if (cd[i]) {
        co[i] = rev[le[cd[i] - 1]++] >> 15 - cd[i];
      }
    }
  }
  return co;
};
var flt = new u8(288);
for (i = 0;i < 144; ++i)
  flt[i] = 8;
var i;
for (i = 144;i < 256; ++i)
  flt[i] = 9;
var i;
for (i = 256;i < 280; ++i)
  flt[i] = 7;
var i;
for (i = 280;i < 288; ++i)
  flt[i] = 8;
var i;
var fdt = new u8(32);
for (i = 0;i < 32; ++i)
  fdt[i] = 5;
var i;
var flm = /* @__PURE__ */ hMap(flt, 9, 0);
var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
var fdm = /* @__PURE__ */ hMap(fdt, 5, 0);
var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
var max = function(a) {
  var m = a[0];
  for (var i = 1;i < a.length; ++i) {
    if (a[i] > m)
      m = a[i];
  }
  return m;
};
var bits = function(d, p, m) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8) >> (p & 7) & m;
};
var bits16 = function(d, p) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p & 7);
};
var shft = function(p) {
  return (p + 7) / 8 | 0;
};
var slc = function(v, s, e) {
  if (s == null || s < 0)
    s = 0;
  if (e == null || e > v.length)
    e = v.length;
  return new u8(v.subarray(s, e));
};
var ec = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  "no callback",
  "invalid UTF-8 data",
  "extra field too long",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data"
];
var err = function(ind, msg, nt) {
  var e = new Error(msg || ec[ind]);
  e.code = ind;
  if (Error.captureStackTrace)
    Error.captureStackTrace(e, err);
  if (!nt)
    throw e;
  return e;
};
var inflt = function(dat, st, buf, dict) {
  var sl = dat.length, dl = dict ? dict.length : 0;
  if (!sl || st.f && !st.l)
    return buf || new u8(0);
  var noBuf = !buf;
  var resize = noBuf || st.i != 2;
  var noSt = st.i;
  if (noBuf)
    buf = new u8(sl * 3);
  var cbuf = function(l) {
    var bl = buf.length;
    if (l > bl) {
      var nbuf = new u8(Math.max(bl * 2, l));
      nbuf.set(buf);
      buf = nbuf;
    }
  };
  var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, { l: lm, d: dm, m: lbt, n: dbt } = st;
  var tbts = sl * 8;
  do {
    if (!lm) {
      final = bits(dat, pos, 1);
      var type = bits(dat, pos + 1, 3);
      pos += 3;
      if (!type) {
        var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
        if (t > sl) {
          if (noSt)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + l);
        buf.set(dat.subarray(s, t), bt);
        st.b = bt += l, st.p = pos = t * 8, st.f = final;
        continue;
      } else if (type == 1)
        lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
      else if (type == 2) {
        var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
        var tl = hLit + bits(dat, pos + 5, 31) + 1;
        pos += 14;
        var ldt = new u8(tl);
        var clt = new u8(19);
        for (var i = 0;i < hcLen; ++i) {
          clt[clim[i]] = bits(dat, pos + i * 3, 7);
        }
        pos += hcLen * 3;
        var clb = max(clt), clbmsk = (1 << clb) - 1;
        var clm = hMap(clt, clb, 1);
        for (var i = 0;i < tl; ) {
          var r = clm[bits(dat, pos, clbmsk)];
          pos += r & 15;
          var s = r >> 4;
          if (s < 16) {
            ldt[i++] = s;
          } else {
            var c = 0, n = 0;
            if (s == 16)
              n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i - 1];
            else if (s == 17)
              n = 3 + bits(dat, pos, 7), pos += 3;
            else if (s == 18)
              n = 11 + bits(dat, pos, 127), pos += 7;
            while (n--)
              ldt[i++] = c;
          }
        }
        var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
        lbt = max(lt);
        dbt = max(dt);
        lm = hMap(lt, lbt, 1);
        dm = hMap(dt, dbt, 1);
      } else
        err(1);
      if (pos > tbts) {
        if (noSt)
          err(0);
        break;
      }
    }
    if (resize)
      cbuf(bt + 131072);
    var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
    var lpos = pos;
    for (;; lpos = pos) {
      var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
      pos += c & 15;
      if (pos > tbts) {
        if (noSt)
          err(0);
        break;
      }
      if (!c)
        err(2);
      if (sym < 256)
        buf[bt++] = sym;
      else if (sym == 256) {
        lpos = pos, lm = null;
        break;
      } else {
        var add = sym - 254;
        if (sym > 264) {
          var i = sym - 257, b = fleb[i];
          add = bits(dat, pos, (1 << b) - 1) + fl[i];
          pos += b;
        }
        var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
        if (!d)
          err(3);
        pos += d & 15;
        var dt = fd[dsym];
        if (dsym > 3) {
          var b = fdeb[dsym];
          dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
        }
        if (pos > tbts) {
          if (noSt)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + 131072);
        var end = bt + add;
        if (bt < dt) {
          var shift = dl - dt, dend = Math.min(dt, end);
          if (shift + bt < 0)
            err(3);
          for (;bt < dend; ++bt)
            buf[bt] = dict[shift + bt];
        }
        for (;bt < end; ++bt)
          buf[bt] = buf[bt - dt];
      }
    }
    st.l = lm, st.p = lpos, st.b = bt, st.f = final;
    if (lm)
      final = 1, st.m = lbt, st.d = dm, st.n = dbt;
  } while (!final);
  return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
};
var wbits = function(d, p, v) {
  v <<= p & 7;
  var o = p / 8 | 0;
  d[o] |= v;
  d[o + 1] |= v >> 8;
};
var wbits16 = function(d, p, v) {
  v <<= p & 7;
  var o = p / 8 | 0;
  d[o] |= v;
  d[o + 1] |= v >> 8;
  d[o + 2] |= v >> 16;
};
var hTree = function(d, mb) {
  var t = [];
  for (var i = 0;i < d.length; ++i) {
    if (d[i])
      t.push({ s: i, f: d[i] });
  }
  var s = t.length;
  var t2 = t.slice();
  if (!s)
    return { t: et, l: 0 };
  if (s == 1) {
    var v = new u8(t[0].s + 1);
    v[t[0].s] = 1;
    return { t: v, l: 1 };
  }
  t.sort(function(a, b) {
    return a.f - b.f;
  });
  t.push({ s: -1, f: 25001 });
  var l = t[0], r = t[1], i0 = 0, i1 = 1, i2 = 2;
  t[0] = { s: -1, f: l.f + r.f, l, r };
  while (i1 != s - 1) {
    l = t[t[i0].f < t[i2].f ? i0++ : i2++];
    r = t[i0 != i1 && t[i0].f < t[i2].f ? i0++ : i2++];
    t[i1++] = { s: -1, f: l.f + r.f, l, r };
  }
  var maxSym = t2[0].s;
  for (var i = 1;i < s; ++i) {
    if (t2[i].s > maxSym)
      maxSym = t2[i].s;
  }
  var tr = new u16(maxSym + 1);
  var mbt = ln(t[i1 - 1], tr, 0);
  if (mbt > mb) {
    var i = 0, dt = 0;
    var lft = mbt - mb, cst = 1 << lft;
    t2.sort(function(a, b) {
      return tr[b.s] - tr[a.s] || a.f - b.f;
    });
    for (;i < s; ++i) {
      var i2_1 = t2[i].s;
      if (tr[i2_1] > mb) {
        dt += cst - (1 << mbt - tr[i2_1]);
        tr[i2_1] = mb;
      } else
        break;
    }
    dt >>= lft;
    while (dt > 0) {
      var i2_2 = t2[i].s;
      if (tr[i2_2] < mb)
        dt -= 1 << mb - tr[i2_2]++ - 1;
      else
        ++i;
    }
    for (;i >= 0 && dt; --i) {
      var i2_3 = t2[i].s;
      if (tr[i2_3] == mb) {
        --tr[i2_3];
        ++dt;
      }
    }
    mbt = mb;
  }
  return { t: new u8(tr), l: mbt };
};
var ln = function(n, l, d) {
  return n.s == -1 ? Math.max(ln(n.l, l, d + 1), ln(n.r, l, d + 1)) : l[n.s] = d;
};
var lc = function(c) {
  var s = c.length;
  while (s && !c[--s])
    ;
  var cl = new u16(++s);
  var cli = 0, cln = c[0], cls = 1;
  var w = function(v) {
    cl[cli++] = v;
  };
  for (var i = 1;i <= s; ++i) {
    if (c[i] == cln && i != s)
      ++cls;
    else {
      if (!cln && cls > 2) {
        for (;cls > 138; cls -= 138)
          w(32754);
        if (cls > 2) {
          w(cls > 10 ? cls - 11 << 5 | 28690 : cls - 3 << 5 | 12305);
          cls = 0;
        }
      } else if (cls > 3) {
        w(cln), --cls;
        for (;cls > 6; cls -= 6)
          w(8304);
        if (cls > 2)
          w(cls - 3 << 5 | 8208), cls = 0;
      }
      while (cls--)
        w(cln);
      cls = 1;
      cln = c[i];
    }
  }
  return { c: cl.subarray(0, cli), n: s };
};
var clen = function(cf, cl) {
  var l = 0;
  for (var i = 0;i < cl.length; ++i)
    l += cf[i] * cl[i];
  return l;
};
var wfblk = function(out, pos, dat) {
  var s = dat.length;
  var o = shft(pos + 2);
  out[o] = s & 255;
  out[o + 1] = s >> 8;
  out[o + 2] = out[o] ^ 255;
  out[o + 3] = out[o + 1] ^ 255;
  for (var i = 0;i < s; ++i)
    out[o + i + 4] = dat[i];
  return (o + 4 + s) * 8;
};
var wblk = function(dat, out, final, syms, lf, df, eb, li, bs, bl, p) {
  wbits(out, p++, final);
  ++lf[256];
  var _a = hTree(lf, 15), { t: dlt, l: mlb } = _a;
  var _b = hTree(df, 15), { t: ddt, l: mdb } = _b;
  var _c = lc(dlt), { c: lclt, n: nlc } = _c;
  var _d = lc(ddt), { c: lcdt, n: ndc } = _d;
  var lcfreq = new u16(19);
  for (var i = 0;i < lclt.length; ++i)
    ++lcfreq[lclt[i] & 31];
  for (var i = 0;i < lcdt.length; ++i)
    ++lcfreq[lcdt[i] & 31];
  var _e = hTree(lcfreq, 7), { t: lct, l: mlcb } = _e;
  var nlcc = 19;
  for (;nlcc > 4 && !lct[clim[nlcc - 1]]; --nlcc)
    ;
  var flen = bl + 5 << 3;
  var ftlen = clen(lf, flt) + clen(df, fdt) + eb;
  var dtlen = clen(lf, dlt) + clen(df, ddt) + eb + 14 + 3 * nlcc + clen(lcfreq, lct) + 2 * lcfreq[16] + 3 * lcfreq[17] + 7 * lcfreq[18];
  if (bs >= 0 && flen <= ftlen && flen <= dtlen)
    return wfblk(out, p, dat.subarray(bs, bs + bl));
  var lm, ll, dm, dl;
  wbits(out, p, 1 + (dtlen < ftlen)), p += 2;
  if (dtlen < ftlen) {
    lm = hMap(dlt, mlb, 0), ll = dlt, dm = hMap(ddt, mdb, 0), dl = ddt;
    var llm = hMap(lct, mlcb, 0);
    wbits(out, p, nlc - 257);
    wbits(out, p + 5, ndc - 1);
    wbits(out, p + 10, nlcc - 4);
    p += 14;
    for (var i = 0;i < nlcc; ++i)
      wbits(out, p + 3 * i, lct[clim[i]]);
    p += 3 * nlcc;
    var lcts = [lclt, lcdt];
    for (var it = 0;it < 2; ++it) {
      var clct = lcts[it];
      for (var i = 0;i < clct.length; ++i) {
        var len = clct[i] & 31;
        wbits(out, p, llm[len]), p += lct[len];
        if (len > 15)
          wbits(out, p, clct[i] >> 5 & 127), p += clct[i] >> 12;
      }
    }
  } else {
    lm = flm, ll = flt, dm = fdm, dl = fdt;
  }
  for (var i = 0;i < li; ++i) {
    var sym = syms[i];
    if (sym > 255) {
      var len = sym >> 18 & 31;
      wbits16(out, p, lm[len + 257]), p += ll[len + 257];
      if (len > 7)
        wbits(out, p, sym >> 23 & 31), p += fleb[len];
      var dst = sym & 31;
      wbits16(out, p, dm[dst]), p += dl[dst];
      if (dst > 3)
        wbits16(out, p, sym >> 5 & 8191), p += fdeb[dst];
    } else {
      wbits16(out, p, lm[sym]), p += ll[sym];
    }
  }
  wbits16(out, p, lm[256]);
  return p + ll[256];
};
var deo = /* @__PURE__ */ new i32([65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632]);
var et = /* @__PURE__ */ new u8(0);
var dflt = function(dat, lvl, plvl, pre, post, st) {
  var s = st.z || dat.length;
  var o = new u8(pre + s + 5 * (1 + Math.ceil(s / 7000)) + post);
  var w = o.subarray(pre, o.length - post);
  var lst = st.l;
  var pos = (st.r || 0) & 7;
  if (lvl) {
    if (pos)
      w[0] = st.r >> 3;
    var opt = deo[lvl - 1];
    var n = opt >> 13, c = opt & 8191;
    var msk_1 = (1 << plvl) - 1;
    var prev = st.p || new u16(32768), head = st.h || new u16(msk_1 + 1);
    var bs1_1 = Math.ceil(plvl / 3), bs2_1 = 2 * bs1_1;
    var hsh = function(i) {
      return (dat[i] ^ dat[i + 1] << bs1_1 ^ dat[i + 2] << bs2_1) & msk_1;
    };
    var syms = new i32(25000);
    var lf = new u16(288), df = new u16(32);
    var lc_1 = 0, eb = 0, i = st.i || 0, li = 0, wi = st.w || 0, bs = 0;
    for (;i + 2 < s; ++i) {
      var hv = hsh(i);
      var imod = i & 32767, pimod = head[hv];
      prev[imod] = pimod;
      head[hv] = imod;
      if (wi <= i) {
        var rem = s - i;
        if ((lc_1 > 7000 || li > 24576) && (rem > 423 || !lst)) {
          pos = wblk(dat, w, 0, syms, lf, df, eb, li, bs, i - bs, pos);
          li = lc_1 = eb = 0, bs = i;
          for (var j = 0;j < 286; ++j)
            lf[j] = 0;
          for (var j = 0;j < 30; ++j)
            df[j] = 0;
        }
        var l = 2, d = 0, ch_1 = c, dif = imod - pimod & 32767;
        if (rem > 2 && hv == hsh(i - dif)) {
          var maxn = Math.min(n, rem) - 1;
          var maxd = Math.min(32767, i);
          var ml = Math.min(258, rem);
          while (dif <= maxd && --ch_1 && imod != pimod) {
            if (dat[i + l] == dat[i + l - dif]) {
              var nl = 0;
              for (;nl < ml && dat[i + nl] == dat[i + nl - dif]; ++nl)
                ;
              if (nl > l) {
                l = nl, d = dif;
                if (nl > maxn)
                  break;
                var mmd = Math.min(dif, nl - 2);
                var md = 0;
                for (var j = 0;j < mmd; ++j) {
                  var ti = i - dif + j & 32767;
                  var pti = prev[ti];
                  var cd = ti - pti & 32767;
                  if (cd > md)
                    md = cd, pimod = ti;
                }
              }
            }
            imod = pimod, pimod = prev[imod];
            dif += imod - pimod & 32767;
          }
        }
        if (d) {
          syms[li++] = 268435456 | revfl[l] << 18 | revfd[d];
          var lin = revfl[l] & 31, din = revfd[d] & 31;
          eb += fleb[lin] + fdeb[din];
          ++lf[257 + lin];
          ++df[din];
          wi = i + l;
          ++lc_1;
        } else {
          syms[li++] = dat[i];
          ++lf[dat[i]];
        }
      }
    }
    for (i = Math.max(i, wi);i < s; ++i) {
      syms[li++] = dat[i];
      ++lf[dat[i]];
    }
    pos = wblk(dat, w, lst, syms, lf, df, eb, li, bs, i - bs, pos);
    if (!lst) {
      st.r = pos & 7 | w[pos / 8 | 0] << 3;
      pos -= 7;
      st.h = head, st.p = prev, st.i = i, st.w = wi;
    }
  } else {
    for (var i = st.w || 0;i < s + lst; i += 65535) {
      var e = i + 65535;
      if (e >= s) {
        w[pos / 8 | 0] = lst;
        e = s;
      }
      pos = wfblk(w, pos + 1, dat.subarray(i, e));
    }
    st.i = s;
  }
  return slc(o, 0, pre + shft(pos) + post);
};
var crct = /* @__PURE__ */ function() {
  var t = new Int32Array(256);
  for (var i = 0;i < 256; ++i) {
    var c = i, k = 9;
    while (--k)
      c = (c & 1 && -306674912) ^ c >>> 1;
    t[i] = c;
  }
  return t;
}();
var crc = function() {
  var c = -1;
  return {
    p: function(d) {
      var cr = c;
      for (var i = 0;i < d.length; ++i)
        cr = crct[cr & 255 ^ d[i]] ^ cr >>> 8;
      c = cr;
    },
    d: function() {
      return ~c;
    }
  };
};
var dopt = function(dat, opt, pre, post, st) {
  if (!st) {
    st = { l: 1 };
    if (opt.dictionary) {
      var dict = opt.dictionary.subarray(-32768);
      var newDat = new u8(dict.length + dat.length);
      newDat.set(dict);
      newDat.set(dat, dict.length);
      dat = newDat;
      st.w = dict.length;
    }
  }
  return dflt(dat, opt.level == null ? 6 : opt.level, opt.mem == null ? st.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(dat.length))) * 1.5) : 20 : 12 + opt.mem, pre, post, st);
};
var mrg = function(a, b) {
  var o = {};
  for (var k in a)
    o[k] = a[k];
  for (var k in b)
    o[k] = b[k];
  return o;
};
var b2 = function(d, b) {
  return d[b] | d[b + 1] << 8;
};
var b4 = function(d, b) {
  return (d[b] | d[b + 1] << 8 | d[b + 2] << 16 | d[b + 3] << 24) >>> 0;
};
var b8 = function(d, b) {
  return b4(d, b) + b4(d, b + 4) * 4294967296;
};
var wbytes = function(d, b, v) {
  for (;v; ++b)
    d[b] = v, v >>>= 8;
};
function deflateSync(data, opts) {
  return dopt(data, opts || {}, 0, 0);
}
function inflateSync(data, opts) {
  return inflt(data, { i: 2 }, opts && opts.out, opts && opts.dictionary);
}
var fltn = function(d, p, t, o) {
  for (var k in d) {
    var val = d[k], n = p + k, op = o;
    if (Array.isArray(val))
      op = mrg(o, val[1]), val = val[0];
    if (val instanceof u8)
      t[n] = [val, op];
    else {
      t[n += "/"] = [new u8(0), op];
      fltn(val, n, t, o);
    }
  }
};
var te = typeof TextEncoder != "undefined" && /* @__PURE__ */ new TextEncoder;
var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder;
var tds = 0;
try {
  td.decode(et, { stream: true });
  tds = 1;
} catch (e) {}
var dutf8 = function(d) {
  for (var r = "", i = 0;; ) {
    var c = d[i++];
    var eb = (c > 127) + (c > 223) + (c > 239);
    if (i + eb > d.length)
      return { s: r, r: slc(d, i - 1) };
    if (!eb)
      r += String.fromCharCode(c);
    else if (eb == 3) {
      c = ((c & 15) << 18 | (d[i++] & 63) << 12 | (d[i++] & 63) << 6 | d[i++] & 63) - 65536, r += String.fromCharCode(55296 | c >> 10, 56320 | c & 1023);
    } else if (eb & 1)
      r += String.fromCharCode((c & 31) << 6 | d[i++] & 63);
    else
      r += String.fromCharCode((c & 15) << 12 | (d[i++] & 63) << 6 | d[i++] & 63);
  }
};
function strToU8(str, latin1) {
  if (latin1) {
    var ar_1 = new u8(str.length);
    for (var i = 0;i < str.length; ++i)
      ar_1[i] = str.charCodeAt(i);
    return ar_1;
  }
  if (te)
    return te.encode(str);
  var l = str.length;
  var ar = new u8(str.length + (str.length >> 1));
  var ai = 0;
  var w = function(v) {
    ar[ai++] = v;
  };
  for (var i = 0;i < l; ++i) {
    if (ai + 5 > ar.length) {
      var n = new u8(ai + 8 + (l - i << 1));
      n.set(ar);
      ar = n;
    }
    var c = str.charCodeAt(i);
    if (c < 128 || latin1)
      w(c);
    else if (c < 2048)
      w(192 | c >> 6), w(128 | c & 63);
    else if (c > 55295 && c < 57344)
      c = 65536 + (c & 1023 << 10) | str.charCodeAt(++i) & 1023, w(240 | c >> 18), w(128 | c >> 12 & 63), w(128 | c >> 6 & 63), w(128 | c & 63);
    else
      w(224 | c >> 12), w(128 | c >> 6 & 63), w(128 | c & 63);
  }
  return slc(ar, 0, ai);
}
function strFromU8(dat, latin1) {
  if (latin1) {
    var r = "";
    for (var i = 0;i < dat.length; i += 16384)
      r += String.fromCharCode.apply(null, dat.subarray(i, i + 16384));
    return r;
  } else if (td) {
    return td.decode(dat);
  } else {
    var _a = dutf8(dat), { s, r } = _a;
    if (r.length)
      err(8);
    return s;
  }
}
var slzh = function(d, b) {
  return b + 30 + b2(d, b + 26) + b2(d, b + 28);
};
var zh = function(d, b, z) {
  var fnl = b2(d, b + 28), fn = strFromU8(d.subarray(b + 46, b + 46 + fnl), !(b2(d, b + 8) & 2048)), es = b + 46 + fnl, bs = b4(d, b + 20);
  var _a = z && bs == 4294967295 ? z64e(d, es) : [bs, b4(d, b + 24), b4(d, b + 42)], sc = _a[0], su = _a[1], off = _a[2];
  return [b2(d, b + 10), sc, su, fn, es + b2(d, b + 30) + b2(d, b + 32), off];
};
var z64e = function(d, b) {
  for (;b2(d, b) != 1; b += 4 + b2(d, b + 2))
    ;
  return [b8(d, b + 12), b8(d, b + 4), b8(d, b + 20)];
};
var exfl = function(ex) {
  var le = 0;
  if (ex) {
    for (var k in ex) {
      var l = ex[k].length;
      if (l > 65535)
        err(9);
      le += l + 4;
    }
  }
  return le;
};
var wzh = function(d, b, f, fn, u, c, ce, co) {
  var fl = fn.length, ex = f.extra, col = co && co.length;
  var exl = exfl(ex);
  wbytes(d, b, ce != null ? 33639248 : 67324752), b += 4;
  if (ce != null)
    d[b++] = 20, d[b++] = f.os;
  d[b] = 20, b += 2;
  d[b++] = f.flag << 1 | (c < 0 && 8), d[b++] = u && 8;
  d[b++] = f.compression & 255, d[b++] = f.compression >> 8;
  var dt = new Date(f.mtime == null ? Date.now() : f.mtime), y = dt.getFullYear() - 1980;
  if (y < 0 || y > 119)
    err(10);
  wbytes(d, b, y << 25 | dt.getMonth() + 1 << 21 | dt.getDate() << 16 | dt.getHours() << 11 | dt.getMinutes() << 5 | dt.getSeconds() >> 1), b += 4;
  if (c != -1) {
    wbytes(d, b, f.crc);
    wbytes(d, b + 4, c < 0 ? -c - 2 : c);
    wbytes(d, b + 8, f.size);
  }
  wbytes(d, b + 12, fl);
  wbytes(d, b + 14, exl), b += 16;
  if (ce != null) {
    wbytes(d, b, col);
    wbytes(d, b + 6, f.attrs);
    wbytes(d, b + 10, ce), b += 14;
  }
  d.set(fn, b);
  b += fl;
  if (exl) {
    for (var k in ex) {
      var exf = ex[k], l = exf.length;
      wbytes(d, b, +k);
      wbytes(d, b + 2, l);
      d.set(exf, b + 4), b += 4 + l;
    }
  }
  if (col)
    d.set(co, b), b += col;
  return b;
};
var wzf = function(o, b, c, d, e) {
  wbytes(o, b, 101010256);
  wbytes(o, b + 8, c);
  wbytes(o, b + 10, c);
  wbytes(o, b + 12, d);
  wbytes(o, b + 16, e);
};
function zipSync(data, opts) {
  if (!opts)
    opts = {};
  var r = {};
  var files = [];
  fltn(data, "", r, opts);
  var o = 0;
  var tot = 0;
  for (var fn in r) {
    var _a = r[fn], file = _a[0], p = _a[1];
    var compression = p.level == 0 ? 0 : 8;
    var f = strToU8(fn), s = f.length;
    var com = p.comment, m = com && strToU8(com), ms = m && m.length;
    var exl = exfl(p.extra);
    if (s > 65535)
      err(11);
    var d = compression ? deflateSync(file, p) : file, l = d.length;
    var c = crc();
    c.p(file);
    files.push(mrg(p, {
      size: file.length,
      crc: c.d(),
      c: d,
      f,
      m,
      u: s != fn.length || m && com.length != ms,
      o,
      compression
    }));
    o += 30 + s + exl + l;
    tot += 76 + 2 * (s + exl) + (ms || 0) + l;
  }
  var out = new u8(tot + 22), oe = o, cdl = tot - o;
  for (var i = 0;i < files.length; ++i) {
    var f = files[i];
    wzh(out, f.o, f, f.f, f.u, f.c.length);
    var badd = 30 + f.f.length + exfl(f.extra);
    out.set(f.c, f.o + badd);
    wzh(out, o, f, f.f, f.u, f.c.length, f.o, f.m), o += 16 + badd + (f.m ? f.m.length : 0);
  }
  wzf(out, o, files.length, cdl, oe);
  return out;
}
function unzipSync(data, opts) {
  var files = {};
  var e = data.length - 22;
  for (;b4(data, e) != 101010256; --e) {
    if (!e || data.length - e > 65558)
      err(13);
  }
  var c = b2(data, e + 8);
  if (!c)
    return {};
  var o = b4(data, e + 16);
  var z = o == 4294967295 || c == 65535;
  if (z) {
    var ze = b4(data, e - 12);
    z = b4(data, ze) == 101075792;
    if (z) {
      c = b4(data, ze + 32);
      o = b4(data, ze + 48);
    }
  }
  var fltr = opts && opts.filter;
  for (var i = 0;i < c; ++i) {
    var _a = zh(data, o, z), c_2 = _a[0], sc = _a[1], su = _a[2], fn = _a[3], no = _a[4], off = _a[5], b = slzh(data, off);
    o = no;
    if (!fltr || fltr({
      name: fn,
      size: sc,
      originalSize: su,
      compression: c_2
    })) {
      if (!c_2)
        files[fn] = slc(data, b, b + sc);
      else if (c_2 == 8)
        files[fn] = inflateSync(data.subarray(b, b + sc), { out: new u8(su) });
      else
        err(14, "unknown compression type " + c_2);
    }
  }
  return files;
}

// ../wt-sdkfix/packages/dibble/adapter-sdk/src/package.ts
var MAX_PACKAGE = 5 * 1024 * 1024;
var MAX_UNPACKED = 20 * 1024 * 1024;
var MAX_FILES = 200;
var SEALS = ["checksums.json", "signature.json"];
var hex = (b) => createHash("sha256").update(b).digest("hex");
function digestOf(files) {
  const lines = [...files.keys()].filter((p) => !SEALS.includes(p)).sort().map((p) => `${hex(files.get(p))}  ${p}
`);
  return `sha256-${createHash("sha256").update(lines.join("")).digest("base64")}`;
}
function readFolder(dir) {
  const files = new Map;
  let total = 0;
  const walk = (at, rel) => {
    for (const name of readdirSync(at).sort()) {
      if (name.startsWith(".") || name === "node_modules" || name.endsWith(".dpa"))
        continue;
      const full = path.join(at, name);
      const to = rel ? `${rel}/${name}` : name;
      const s = lstatSync(full);
      if (s.isSymbolicLink())
        throw new Error(`${to} is a link. A package holds plain files only.`);
      if (s.isDirectory())
        walk(full, to);
      else {
        if (!insidePath(to))
          throw new Error(`${to} has a name a package can't hold.`);
        total += s.size;
        if (total > MAX_UNPACKED || files.size >= MAX_FILES)
          throw new Error("The folder is too big for an adapter (20 MB, 200 files).");
        files.set(to, readFileSync(full));
      }
    }
  };
  walk(dir, "");
  return files;
}
function unzip(bytes) {
  if (bytes.byteLength > MAX_PACKAGE)
    throw new Error("The package is over 5 MB.");
  let total = 0;
  let count = 0;
  const seen = new Set;
  let unpacked;
  try {
    unpacked = unzipSync(bytes, {
      filter: (f) => {
        if (f.name.endsWith("/"))
          return false;
        if (!insidePath(f.name))
          throw new Error(`It holds "${f.name}", which would land outside the package or has a name a package can't hold.`);
        const lower = f.name.toLowerCase();
        if (seen.has(lower))
          throw new Error(`It holds "${f.name}" twice.`);
        seen.add(lower);
        total += f.originalSize;
        if (total > MAX_UNPACKED || ++count > MAX_FILES)
          throw new Error("It unpacks to more than an adapter can be (20 MB, 200 files).");
        return true;
      }
    });
  } catch (e) {
    const message = e.message;
    throw new Error(message.startsWith("It ") ? message : "That isn't a .dpa file (a zip).");
  }
  return new Map(Object.entries(unpacked));
}
var OWN = /^(\.\.?\/|node:|bun:)|^bun$/;
var ours = (name) => OWN.test(name) || isBuiltin(name);
function importProblem(files) {
  for (const [name, bytes] of files) {
    if (!/\.(js|mjs|ts)$/.test(name) || name.endsWith(".d.ts"))
      continue;
    let imports;
    try {
      imports = new Bun.Transpiler({ loader: name.endsWith(".ts") ? "ts" : "js" }).scanImports(new TextDecoder().decode(bytes));
    } catch {
      return `${name} isn't code that can be read`;
    }
    const outside = imports.find((i) => !ours(i.path));
    if (outside)
      return `${name} imports "${outside.path}", which isn't in the package. Build it into one file with dibble adapter pack.`;
  }
  return;
}
var signerOf = (publicKey) => createHash("sha256").update(Buffer.from(publicKey, "base64")).digest("hex").slice(0, 16);
function check(files, options = {}) {
  const read = (p) => new TextDecoder().decode(files.get(p));
  const json = (p) => {
    try {
      return JSON.parse(read(p));
    } catch {
      throw new Error(`${p} isn't JSON.`);
    }
  };
  if (!files.has("adapter.json"))
    throw new Error("There's no adapter.json at the top of the package.");
  const value = json("adapter.json");
  const problem = manifestProblem(value, options.dibbleVersion);
  if (problem)
    throw new Error(`The adapter can't be used: ${problem}.`);
  const manifest = value;
  let logo = null;
  if (typeof manifest.logo === "string") {
    if (!files.has(manifest.logo))
      throw new Error(`The logo ${manifest.logo} isn't in the package.`);
    logo = read(manifest.logo);
    const bad = logoProblem(logo);
    if (bad)
      throw new Error(`The adapter can't be used: ${bad}.`);
  }
  if (manifest.entry && !files.has(manifest.entry))
    throw new Error(`The entry ${manifest.entry} isn't in the package.`);
  if (manifest.entry && options.bundled !== false) {
    const bad = importProblem(files);
    if (bad)
      throw new Error(`The adapter can't be used: ${bad}`);
  }
  const digest = digestOf(files);
  if (files.has("checksums.json") && json("checksums.json").digest !== digest)
    throw new Error("The package's checksum doesn't match its contents.");
  let signer = null;
  if (files.has("signature.json")) {
    const s = json("signature.json");
    let good = false;
    try {
      good = verify(null, Buffer.from(digest), createPublicKey({ key: Buffer.from(String(s.key), "base64"), format: "der", type: "spki" }), Buffer.from(String(s.signature), "base64"));
    } catch {}
    if (!good)
      throw new Error("The package is signed, and the signature doesn't match its contents.");
    signer = signerOf(String(s.key));
  }
  return { manifest, files, digest, logo, signer };
}
async function pack(dir, options = {}) {
  const source = check(readFolder(dir), { dibbleVersion: options.dibbleVersion, bundled: false });
  const m = { ...source.manifest };
  const files = new Map;
  if (m.entry) {
    const built = await Bun.build({ entrypoints: [path.join(dir, m.entry)], target: "bun", format: "esm" }).catch((e) => {
      throw new Error(`The code didn't build: ${(e.errors ?? [e]).map(String).join("; ")}`);
    });
    if (!built.success)
      throw new Error(`The code didn't build: ${built.logs.map(String).join("; ")}`);
    files.set("adapter.js", new Uint8Array(await built.outputs[0].arrayBuffer()));
    m.entry = "adapter.js";
  }
  files.set("adapter.json", new TextEncoder().encode(JSON.stringify(m, null, 2) + `
`));
  if (typeof m.logo === "string")
    files.set(m.logo, source.files.get(m.logo));
  if (source.files.has("README.md"))
    files.set("README.md", source.files.get("README.md"));
  const digest = digestOf(files);
  files.set("checksums.json", new TextEncoder().encode(JSON.stringify({ digest, files: Object.fromEntries([...files].map(([p, b]) => [p, hex(b)])) }, null, 2) + `
`));
  if (options.key) {
    const key = createPrivateKey(options.key);
    const publicKey = createPublicKey(key).export({ type: "spki", format: "der" }).toString("base64");
    files.set("signature.json", new TextEncoder().encode(JSON.stringify({ key: publicKey, signature: sign(null, Buffer.from(digest), key).toString("base64") }) + `
`));
  }
  check(files, { dibbleVersion: options.dibbleVersion });
  const bytes = zipSync(Object.fromEntries(files), { level: 9, mtime: new Date("2000-01-01T00:00:00Z") });
  if (bytes.byteLength > MAX_PACKAGE)
    throw new Error("The package is over 5 MB.");
  return { bytes, digest, name: `${m.id}-${m.version}.dpa` };
}
// ../wt-sdkfix/packages/dibble/adapter-sdk/src/source.ts
import { createHash as createHash2 } from "crypto";
import { execFile } from "child_process";
import { existsSync, mkdtempSync, rmSync, statSync, readFileSync as readFileSync2 } from "fs";
import { homedir, tmpdir } from "os";
import path2 from "path";
import { gunzipSync } from "zlib";
var expand = (p) => p === "~" || p.startsWith("~/") ? path2.join(homedir(), p.slice(1)) : p;
function parseSource(input) {
  const text = input.trim();
  if (text.startsWith("npm:"))
    return { kind: "npm", text: text.slice(4), host: "registry.npmjs.org" };
  if (/^(git\+)?(https?|ssh|file):\/\//.test(text) || /^git@[\w.-]+:/.test(text)) {
    const url = text.replace(/^git\+/, "");
    const [address] = url.split("#");
    const host = url.startsWith("git@") ? url.slice(4, url.indexOf(":")) : new URL(url).host || null;
    const repo = text.startsWith("git") || url.startsWith("ssh:") || url.startsWith("file:") || address.endsWith(".git") || /^https:\/\/(github\.com|gitlab\.com|codeberg\.org|bitbucket\.org)\/[^/]+\/[^/]+\/?$/.test(address);
    return { kind: repo ? "git" : "url", text: url, host };
  }
  const file = path2.resolve(expand(text));
  if (existsSync(file))
    return { kind: statSync(file).isDirectory() ? "folder" : "file", text: file, host: null };
  if (/^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*(@[\w.-]+)?$/.test(text))
    return { kind: "npm", text, host: "registry.npmjs.org" };
  throw new Error("Give a folder, a .dpa file, a git or https address, or npm:<package>.");
}
var secure = (url) => url.protocol === "https:" || url.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
async function download(address, limit = MAX_PACKAGE, f = fetch) {
  let url = new URL(address);
  for (let hop = 0;hop < 5; hop++) {
    if (!secure(url))
      throw new Error("The address must start with https://.");
    const r = await f(url, { redirect: "manual", signal: AbortSignal.timeout(20000) });
    const next = r.status >= 300 && r.status < 400 ? r.headers.get("location") : null;
    if (next) {
      url = new URL(next, url);
      continue;
    }
    if (!r.ok)
      throw new Error(`${url.host} answered ${r.status}.`);
    const chunks = [];
    let size = 0;
    for await (const chunk of r.body) {
      size += chunk.byteLength;
      if (size > limit)
        throw new Error(`${url.host} sent more than an adapter can be.`);
      chunks.push(chunk);
    }
    return new Uint8Array(Buffer.concat(chunks));
  }
  throw new Error("The address redirects too many times.");
}
var run = (args, cwd) => new Promise((resolve, reject) => execFile("git", args, { cwd, timeout: 60000, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } }, (error, stdout, stderr) => error ? reject(new Error(`git couldn't fetch it: ${stderr.trim().split(`
`).at(-1) ?? error.message}`)) : resolve(stdout.trim())));
async function fromGit(text) {
  const [url, spec = ""] = text.split("#");
  const [ref, folder = ""] = spec.split(":");
  if (url.startsWith("-") || ref.startsWith("-") || folder && !insidePath(folder))
    throw new Error("That isn't a git address.");
  const temp = mkdtempSync(path2.join(tmpdir(), "dibble-adapter-"));
  try {
    await run(["-c", "core.symlinks=false", "-c", "protocol.ext.allow=never", "clone", "--quiet", "--depth", "1", "--no-tags", "--", url, temp]);
    if (ref) {
      await run(["fetch", "--quiet", "--depth", "1", "origin", ref], temp);
      await run(["-c", "core.symlinks=false", "checkout", "--quiet", "FETCH_HEAD"], temp);
    }
    return readFolder(folder ? path2.join(temp, folder) : temp);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
function untar(bytes) {
  const data = gunzipSync(bytes, { maxOutputLength: MAX_UNPACKED });
  const files = new Map;
  const field = (at, from, length) => data.subarray(at + from, at + from + length).toString().replace(/\0[\s\S]*$/, "");
  for (let at = 0;at + 512 <= data.length; ) {
    const name = field(at, 0, 100);
    if (!name)
      break;
    const size = Number.parseInt(field(at, 124, 12).trim() || "0", 8);
    const type = field(at, 156, 1);
    const prefix = field(at, 345, 155);
    const full = (prefix ? `${prefix}/${name}` : name).replace(/^[^/]+\//, "");
    if ((type === "0" || type === "") && insidePath(full))
      files.set(full, new Uint8Array(data.subarray(at + 512, at + 512 + size)));
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return files;
}
async function fromNpm(spec, f) {
  const at = spec.lastIndexOf("@");
  const name = at > 0 ? spec.slice(0, at) : spec;
  const version = at > 0 ? spec.slice(at + 1) : "latest";
  const info = JSON.parse(new TextDecoder().decode(await download(`https://registry.npmjs.org/${name.replace("/", "%2F")}/${encodeURIComponent(version)}`, 1024 * 1024, f)));
  if (!info.dist?.tarball || !info.dist.integrity?.startsWith("sha512-"))
    throw new Error(`npm has no ${spec} to download.`);
  const tar = await download(info.dist.tarball, MAX_PACKAGE, f);
  if (`sha512-${createHash2("sha512").update(tar).digest("base64")}` !== info.dist.integrity)
    throw new Error("What npm sent doesn't match its own checksum.");
  return untar(tar);
}
var isZip = (b) => b[0] === 80 && b[1] === 75;
async function fromURL(address, f) {
  const bytes = await download(address, MAX_PACKAGE, f);
  if (isZip(bytes))
    return unzip(bytes);
  let m;
  try {
    m = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error("That address is neither a .dpa file nor an adapter.json.");
  }
  const files = new Map([["adapter.json", bytes]]);
  for (const beside of [m.logo, m.entry])
    if (typeof beside === "string" && insidePath(beside))
      files.set(beside, await download(new URL(beside, address).toString(), MAX_PACKAGE, f));
  return files;
}
async function open(source, options = {}) {
  const f = options.fetch ?? fetch;
  const files = source.kind === "upload" ? unzip(options.upload) : source.kind === "folder" ? readFolder(source.text) : source.kind === "file" ? unzip(readFileSync2(source.text)) : source.kind === "git" ? await fromGit(source.text) : source.kind === "npm" ? await fromNpm(source.text, f) : await fromURL(source.text, f);
  return check(files, { dibbleVersion: options.dibbleVersion, bundled: source.kind !== "folder" });
}
export {
  check,
  codeEntryProblem,
  logoProblem,
  manifestProblem,
  open,
  pack,
  parseIndex,
  parseSource,
  readFolder,
  remoteProblem,
  toAdapter
};
