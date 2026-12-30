import { expect, test } from "bun:test"
import path from "node:path"
import { check, readFolder, remoteProblem, toAdapter } from "../scripts/lib.mjs"

const dir = path.join(import.meta.dir, "../examples/url-templates")
const { manifest } = check(readFolder(dir))

test("data only, and good enough for the online index", () => {
  expect(manifest.entry).toBeUndefined()
  expect(remoteProblem(toAdapter({ ...manifest, logo: undefined }))).toBeUndefined()
})

test("every blank has a field, and the values make the address meant", () => {
  const values: Record<string, string> = { region: "eu-west-1", project: "p1", deployment: "d1" }
  expect(manifest.baseURL!.replace(/\{(\w+)\}/g, (_: string, k: string) => values[k]!)).toBe("https://eu-west-1-inference.example.com/v1/projects/p1/deployments/d1")
})

test("a blank cannot choose the domain, and the key cannot be smuggled into a header", () => {
  const listed = toAdapter({ ...manifest, logo: undefined })
  expect(remoteProblem({ ...listed, baseURL: "https://inference.{region}/v1" })).toContain("domain")
  expect(remoteProblem({ ...listed, headers: { authorization: "x" } })).toContain("can't set")
})
