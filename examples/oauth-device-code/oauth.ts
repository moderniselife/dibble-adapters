// OAuth 2.0 for a program with no browser of its own: the device grant (RFC 8628), then refresh (RFC 6749 6).

export const ISSUER = "https://auth.example.com"
export const CLIENT_ID = "dibble-example"
export const SCOPE = "models offline_access"

export type Tokens = { access_token: string; refresh_token?: string; expires_in?: number }
export type Device = { device_code: string; user_code: string; verification_uri: string; interval?: number; expires_in: number }

async function post(f: typeof fetch, path: string, form: Record<string, string>) {
  const r = await f(`${ISSUER}${path}`, {
    method: "POST",
    redirect: "error",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams({ client_id: CLIENT_ID, ...form }).toString(),
    signal: AbortSignal.timeout(8000),
  })
  return { ok: r.ok, status: r.status, body: (await r.json().catch(() => ({}))) as Record<string, any> }
}

export async function deviceSignIn(
  show: (device: Device) => void,
  f: typeof fetch = fetch,
  wait: (ms: number) => Promise<unknown> = (ms) => new Promise((r) => setTimeout(r, ms)),
): Promise<Tokens> {
  const started = await post(f, "/oauth/device/code", { scope: SCOPE })
  if (!started.ok) throw new Error(`Sign-in couldn't start (${started.status}).`)
  const device = started.body as Device
  show(device)
  let interval = device.interval ?? 5
  for (let waited = 0; waited < device.expires_in; waited += interval) {
    await wait(interval * 1000)
    const r = await post(f, "/oauth/token", { grant_type: "urn:ietf:params:oauth:grant-type:device_code", device_code: device.device_code })
    if (r.ok) return r.body as Tokens
    if (r.body.error === "slow_down") interval += 5
    else if (r.body.error !== "authorization_pending") throw new Error(`Sign-in was refused: ${r.body.error ?? r.status}.`)
  }
  throw new Error("The code ran out before anyone approved it.")
}

export async function refresh(refreshToken: string, f: typeof fetch = fetch): Promise<Tokens> {
  const r = await post(f, "/oauth/token", { grant_type: "refresh_token", refresh_token: refreshToken })
  // (never put the token in an error)
  if (!r.ok) throw new Error(`The sign-in has run out or was withdrawn (${r.body.error ?? r.status}). Sign in again.`)
  return r.body as Tokens
}
