// Packs code adapters into dist/<id>-<version>.dpa, the way `dibble adapter pack` does. With no argument, every code
// adapter under examples/ and official/; data-only ones are checked and skipped.
//   bun scripts/pack.mjs [folder ...]
import { mkdirSync, readdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { check, pack, readFolder } from "./lib.mjs"
import { root } from "./entries.mjs"

const folders = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["examples", "official"].flatMap((parent) => readdirSync(path.join(root, parent)).map((name) => path.join(parent, name)))

mkdirSync(path.join(root, "dist"), { recursive: true })
for (const folder of folders) {
  const dir = path.resolve(root, folder)
  const { manifest } = check(readFolder(dir), { bundled: false })
  if (!manifest.entry) {
    console.log(`${folder}: data only, checked`)
    continue
  }
  const built = await pack(dir)
  writeFileSync(path.join(root, "dist", built.name), built.bytes)
  console.log(`${folder}: dist/${built.name} ${built.digest}`)
}
