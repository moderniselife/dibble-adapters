// Builds index/index.json, the file Dibble reads, raising its serial when the contents change. Sign it afterwards
// where the key is (README.md, "Publishing").
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import path from "node:path"
import { parseIndex } from "./lib.mjs"
import { collect, root } from "./entries.mjs"

const { adapters, code, builtin, official, problems } = collect()
if (problems.length) {
  console.error(problems.join("\n"))
  process.exit(1)
}
const file = path.join(root, "index", "index.json")
const before = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { serial: 0 }
// `builtin` is for readers of this file: Dibble uses the built-ins it ships with.
// `official` names the entries Mojo Layers maintains. It sits beside the lists, as Dibble refuses an entry with a
// field it doesn't know.
const contents = { adapters, code, builtin, official }
const same = JSON.stringify(contents) === JSON.stringify({ adapters: before.adapters, code: before.code, builtin: before.builtin, official: before.official })
const serial = same ? before.serial : before.serial + 1
const text = JSON.stringify({ serial, ...contents }, null, 2) + "\n"
const read = parseIndex(new TextEncoder().encode(text))
if (read.error || read.skipped.length) {
  console.error(read.error ?? read.skipped.join("\n"))
  process.exit(1)
}
mkdirSync(path.dirname(file), { recursive: true })
writeFileSync(file, text)
if (!same) rmSync(`${file}.sig`, { force: true })
console.log(`index/index.json: serial ${serial}, ${adapters.length} adapters, ${code.length} code entries, ${official.length} official${same ? " (unchanged)" : ": sign it"}`)
