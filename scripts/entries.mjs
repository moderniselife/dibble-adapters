// The repository's contents as the index takes them: declarative adapters (adapters/<id>/) and code entries
// (entries/<id>.json). Reading only; nothing from a submission is run.
import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { check, codeEntryProblem, readFolder, remoteProblem, toAdapter } from "./lib.mjs"

export const root = path.resolve(import.meta.dirname, "..")
const dirs = (name) => (existsSync(path.join(root, name)) ? readdirSync(path.join(root, name), { withFileTypes: true }).filter((e) => !e.name.startsWith(".")) : [])

const hasCode = (parent, id) => {
  try {
    return !!JSON.parse(readFileSync(path.join(root, parent, id, "adapter.json"), "utf8")).entry
  } catch {
    return false
  }
}

export function collect() {
  const problems = []
  const adapters = []
  const code = []
  const builtin = dirs("builtin").map((e) => e.name).sort()
  const ids = new Set(builtin)
  const take = (id, where) => (ids.has(id) ? problems.push(`${where}: the id "${id}" is taken`) : ids.add(id))

  // official/<id>/ is maintained by Mojo Layers: data only (listed like adapters/) or code (listed by entries/<id>.json).
  const official = dirs("official").map((e) => e.name).sort()
  const data = official.filter((id) => !hasCode("official", id))
  for (const [parent, id] of [...dirs("adapters").map((e) => ["adapters", e.name]), ...data.map((id) => ["official", id])].sort((a, b) => a[1].localeCompare(b[1]))) {
    const where = `${parent}/${id}`
    try {
      const files = readFolder(path.join(root, where))
      const extra = [...files.keys()].filter((f) => !["adapter.json", "logo.svg", "README.md"].includes(f))
      if (extra.length) throw new Error(`holds ${extra.join(", ")}: only adapter.json, logo.svg and README.md`)
      const opened = check(files)
      if (opened.manifest.entry) throw new Error("has code: code adapters are listed in entries/")
      if (opened.manifest.id !== id) throw new Error("its folder and id differ")
      if (opened.manifest.logo !== "logo.svg") throw new Error('needs "logo": "logo.svg"')
      const adapter = { ...toAdapter({ ...opened.manifest, logo: undefined }), icon: opened.logo }
      const problem = remoteProblem(adapter)
      if (problem) throw new Error(problem)
      take(id, where)
      adapters.push(adapter)
    } catch (error) {
      problems.push(`${where}: ${error.message}`)
    }
  }
  for (const e of dirs("entries").filter((e) => e.name.endsWith(".json")).sort((a, b) => a.name.localeCompare(b.name))) {
    const where = `entries/${e.name}`
    try {
      const entry = JSON.parse(readFileSync(path.join(root, where), "utf8"))
      const problem = codeEntryProblem(entry)
      if (problem) throw new Error(problem)
      if (`${entry.id}.json` !== e.name) throw new Error("its file name and id differ")
      take(entry.id, where)
      code.push(entry)
    } catch (error) {
      problems.push(`${where}: ${error.message}`)
    }
  }
    // A code adapter of ours must be listed, as the folder is now.
  for (const id of official.filter((id) => hasCode("official", id))) {
    try {
      const { manifest, digest } = check(readFolder(path.join(root, "official", id)), { bundled: false })
      const entry = code.find((c) => c.id === id)
      if (manifest.id !== id) throw new Error("its folder and id differ")
      if (!entry) throw new Error(`has no entries/${id}.json (bun scripts/official.mjs <commit>)`)
      if (entry.digest !== digest || entry.version !== manifest.version) throw new Error(`entries/${id}.json is for another version of it (bun scripts/official.mjs <commit>)`)
    } catch (error) {
      problems.push(`official/${id}: ${error.message}`)
    }
  }
  return { adapters, code, builtin, official, problems }
}
