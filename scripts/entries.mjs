// The repository's contents as the index takes them: declarative adapters (adapters/<id>/) and code entries
// (entries/<id>.json). Reading only; nothing from a submission is run.
import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { check, codeEntryProblem, readFolder, remoteProblem, toAdapter } from "./lib.mjs"

export const root = path.resolve(import.meta.dirname, "..")
const dirs = (name) => (existsSync(path.join(root, name)) ? readdirSync(path.join(root, name), { withFileTypes: true }).filter((e) => !e.name.startsWith(".")) : [])

export function collect() {
  const problems = []
  const adapters = []
  const code = []
  const builtin = dirs("builtin").map((e) => e.name).sort()
  const ids = new Set(builtin)
  const take = (id, where) => (ids.has(id) ? problems.push(`${where}: the id "${id}" is taken`) : ids.add(id))

  for (const e of dirs("adapters").sort((a, b) => a.name.localeCompare(b.name))) {
    const where = `adapters/${e.name}`
    try {
      if (!e.isDirectory()) throw new Error("adapters/ holds one folder per provider")
      const files = readFolder(path.join(root, where))
      const extra = [...files.keys()].filter((f) => !["adapter.json", "logo.svg", "README.md"].includes(f))
      if (extra.length) throw new Error(`holds ${extra.join(", ")}: only adapter.json, logo.svg and README.md`)
      const opened = check(files)
      if (opened.manifest.entry) throw new Error("has code: code adapters are listed in entries/")
      if (opened.manifest.id !== e.name) throw new Error("its folder and id differ")
      if (opened.manifest.logo !== "logo.svg") throw new Error('needs "logo": "logo.svg"')
      const adapter = { ...toAdapter({ ...opened.manifest, logo: undefined }), icon: opened.logo }
      const problem = remoteProblem(adapter)
      if (problem) throw new Error(problem)
      take(e.name, where)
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
  return { adapters, code, builtin, problems }
}
