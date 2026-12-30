// Checks every submission (schema, logo, secrets, digests). CI runs it on each pull request.
//   bun scripts/validate.mjs            also downloads each code entry's package and checks its digest
//   bun scripts/validate.mjs --offline
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { check, open, parseSource, readFolder } from "./lib.mjs"
import { collect, root } from "./entries.mjs"

const { adapters, code, builtin, problems } = collect()

// The built-ins are here for reference (Dibble has its own copy): their manifests only need to be readable.
for (const id of builtin)
  try {
    const m = JSON.parse(readFileSync(path.join(root, "builtin", id, "adapter.json"), "utf8"))
    if (m.id !== id) throw new Error("its folder and id differ")
  } catch (e) {
    problems.push(`builtin/${id}: ${e.message}`)
  }

for (const e of existsSync(path.join(root, "examples")) ? readdirSync(path.join(root, "examples")) : [])
  try {
    check(readFolder(path.join(root, "examples", e)), { bundled: false })
  } catch (error) {
    problems.push(`examples/${e}: ${error.message}`)
  }

// Nothing that looks like a real key or private key.
const SECRET = /-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(sk-[A-Za-z0-9_-]{20,}|sk-ant-[A-Za-z0-9_-]{10,}|gh[pousr]_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|xox[baprs]-[A-Za-z0-9-]{10,}|hf_[A-Za-z0-9]{30,}|gsk_[A-Za-z0-9]{30,})/
const walk = (dir) => readdirSync(dir).flatMap((f) => (f === ".git" || f === "node_modules" ? [] : statSync(path.join(dir, f)).isDirectory() ? walk(path.join(dir, f)) : [path.join(dir, f)]))
for (const file of walk(root)) {
  const rel = path.relative(root, file)
  if (rel !== "scripts/validate.mjs" && SECRET.test(readFileSync(file, "utf8"))) problems.push(`${rel}: looks like it holds a key`)
}

if (!process.argv.includes("--offline"))
  for (const entry of code)
    try {
      // fetched and read, never run
      const opened = await open(parseSource(entry.source))
      if (opened.digest !== entry.digest) throw new Error(`the package's digest is ${opened.digest}, not the one listed`)
      if (opened.manifest.id !== entry.id || opened.manifest.version !== entry.version) throw new Error("the package's id or version differs from the entry")
    } catch (e) {
      problems.push(`entries/${entry.id}.json: ${e.message}`)
    }

if (problems.length) {
  console.error(problems.join("\n"))
  process.exit(1)
}
console.log(`ok: ${adapters.length} adapters, ${code.length} code entries, ${builtin.length} built-ins`)
