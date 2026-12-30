// Writes entries/<id>.json for each official code adapter, pointing at a pushed commit of this repository.
//   bun scripts/official.mjs <40-character commit>
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { check, readFolder } from "./lib.mjs"
import { root } from "./entries.mjs"

const commit = process.argv[2]
if (!/^[0-9a-f]{40}$/.test(commit ?? "")) throw new Error("usage: bun scripts/official.mjs <40-character commit>")
const marks = { "workers-ai": ["CF", "#f38020"], "google-ai-studio": ["Ge", "#4285f4"] }

mkdirSync(path.join(root, "entries"), { recursive: true })
for (const id of existsSync(path.join(root, "official")) ? readdirSync(path.join(root, "official")) : []) {
  const opened = check(readFolder(path.join(root, "official", id)), { bundled: false })
  const m = opened.manifest
  if (!m.entry) continue
  // the entry must describe what is at that commit, not only what is on this disk
  execFileSync("git", ["diff", "--quiet", commit, "--", `official/${id}`], { cwd: root })
  const [mark, color] = marks[id] ?? [m.name.slice(0, 2), "#64748b"]
  const entry = {
    id: m.id,
    name: m.name,
    description: m.description,
    publisher: m.publisher,
    version: m.version,
    source: `https://github.com/moderniselife/dibble-adapters#${commit}:official/${id}`,
    digest: opened.digest,
    logo: { mark, color },
    icon: opened.logo,
    ...(m.words ? { words: m.words } : {}),
  }
  writeFileSync(path.join(root, "entries", `${id}.json`), JSON.stringify(entry, null, 2) + "\n")
  console.log(`entries/${id}.json: ${opened.digest}`)
}
