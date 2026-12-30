// The index's signing key and signature (Ed25519). Plain Node, no packages, so it runs where the key lives.
//   node scripts/sign.mjs keygen <key file>            once: writes the private key, prints the public one
//   node scripts/sign.mjs public <key file>            prints the public key
//   node scripts/sign.mjs sign <key file> <index.json> writes <index.json>.sig beside it
//   node scripts/sign.mjs verify <public key> <index.json>
import { createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify } from "node:crypto"
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"

const [command, key, index] = process.argv.slice(2)
const publicText = (k) => (k.type === "public" ? k : createPublicKey(k)).export({ type: "spki", format: "der" }).toString("base64")

if (command === "keygen" && key) {
  if (existsSync(key)) throw new Error("A key is already there. Keep it: a new one stops installed apps reading the index.")
  mkdirSync(path.dirname(path.resolve(key)), { recursive: true })
  const pair = generateKeyPairSync("ed25519")
  writeFileSync(key, pair.privateKey.export({ type: "pkcs8", format: "pem" }), { mode: 0o600, flag: "wx" })
  try {
    chmodSync(key, 0o600)
  } catch {}
  console.log(publicText(pair.publicKey))
} else if (command === "public" && key) {
  console.log(publicText(createPrivateKey(readFileSync(key, "utf8"))))
} else if (command === "sign" && key && index) {
  const bytes = readFileSync(index)
  if (!Number.isInteger(JSON.parse(bytes.toString()).serial)) throw new Error("The index needs a whole number serial.")
  const privateKey = createPrivateKey(readFileSync(key, "utf8"))
  writeFileSync(`${index}.sig`, sign(null, bytes, privateKey).toString("base64") + "\n")
  console.log(`Signed. Public key: ${publicText(privateKey)}`)
} else if (command === "verify" && key && index) {
  const publicKey = createPublicKey({ key: Buffer.from(key, "base64"), format: "der", type: "spki" })
  const good = verify(null, readFileSync(index), publicKey, Buffer.from(readFileSync(`${index}.sig`, "utf8").trim(), "base64"))
  console.log(good ? "The signature matches." : "The signature does NOT match.")
  process.exit(good ? 0 : 1)
} else {
  console.log("usage: node scripts/sign.mjs keygen|public <key file> | sign <key file> <index.json> | verify <public key> <index.json>")
  process.exit(2)
}
