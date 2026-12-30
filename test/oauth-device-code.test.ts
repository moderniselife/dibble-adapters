import { beforeEach, expect, test } from "bun:test"
import adapter, { accessToken, forget } from "../examples/oauth-device-code/adapter"
import { deviceSignIn } from "../examples/oauth-device-code/oauth"
import { mockContext } from "../examples/mock-echo/testing"

const TOKEN = "POST https://auth.example.com/oauth/token"
beforeEach(forget)

test("device sign-in waits while pending, slows down when asked, and returns the tokens", async () => {
  const answers = [
    Response.json({ error: "authorization_pending" }, { status: 400 }),
    Response.json({ error: "slow_down" }, { status: 400 }),
    Response.json({ access_token: "a", refresh_token: "r" }),
  ]
  const { context } = mockContext({
    "POST https://auth.example.com/oauth/device/code": Response.json({ device_code: "d", user_code: "ABCD", verification_uri: "https://auth.example.com/device", interval: 1, expires_in: 60 }),
    [TOKEN]: () => answers.shift()!,
  })
  const waits: number[] = []
  let shown = ""
  const tokens = await deviceSignIn((d) => (shown = d.user_code), context.fetch, async (ms) => void waits.push(ms))
  expect([shown, tokens.refresh_token, waits]).toEqual(["ABCD", "r", [1000, 1000, 6000]])
})

test("one renewal at a time, kept until it is nearly out, then renewed with the newest refresh token", async () => {
  let n = 0
  const { context, seen, logs } = mockContext({ [TOKEN]: () => Response.json({ access_token: `access-${++n}`, refresh_token: `refresh-${n}`, expires_in: 600 }) })
  expect(await Promise.all([accessToken(context, 0), accessToken(context, 0)])).toEqual(["access-1", "access-1"])
  expect(await accessToken(context, 500_000)).toBe("access-1")
  expect(await accessToken(context, 560_000)).toBe("access-2")
  expect(seen).toHaveLength(2)
  expect(new URLSearchParams(seen[1]!.body).get("refresh_token")).toBe("refresh-1")
  expect(logs.join()).not.toContain("refresh-1")
})

test("a replaced refresh token is saved, and the session carries on under it", async () => {
  let n = 0
  const saved: string[] = []
  const { context, seen } = mockContext({ [TOKEN]: () => Response.json({ access_token: `access-${++n}`, refresh_token: `refresh-${n}`, expires_in: 600 }) })
  context.saveKey = async (key: string) => {
    saved.push(key)
    context.key = key
  }
  expect(await accessToken(context, 0)).toBe("access-1")
  // the next request reads the new key: same session, no second renewal
  expect(await accessToken(context, 1000)).toBe("access-1")
  expect([saved, seen.length]).toEqual([["refresh-1"], 1])
  // after a restart, the saved token is the one used
  forget()
  await accessToken(context, 0)
  expect(new URLSearchParams(seen[1]!.body).get("refresh_token")).toBe("refresh-1")
  expect(saved).toEqual(["refresh-1", "refresh-2"])
})

test("a save that fails doesn't stop the request", async () => {
  const { context, logs } = mockContext({ [TOKEN]: Response.json({ access_token: "access", refresh_token: "newer" }) })
  context.saveKey = async () => {
    throw new Error("disk full")
  }
  expect(await accessToken(context, 0)).toBe("access")
  expect(logs.join()).toContain("disk full")
  expect(logs.join()).not.toContain("newer")
})

test("the saved refresh token never reaches the API, even when renewing fails", async () => {
  const request = { url: "https://api.example.com/v1/chat/completions", method: "POST", headers: { authorization: "Bearer test-key", "content-type": "application/json" } }
  const good = mockContext({ [TOKEN]: Response.json({ access_token: "access" }) })
  expect((await adapter.request(request, good.context)).headers.authorization).toBe("Bearer access")
  forget()
  const bad = mockContext({ [TOKEN]: Response.json({ error: "invalid_grant" }, { status: 400 }) })
  const sent = await adapter.request(request, bad.context)
  expect(sent.headers).toEqual({ "content-type": "application/json" } as never)
  expect(bad.logs.join()).toContain("invalid_grant")
  expect(bad.logs.join()).not.toContain("test-key")
})
