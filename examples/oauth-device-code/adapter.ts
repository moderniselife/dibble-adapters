import { refresh } from "./oauth"
import type { AdapterContext, AdapterModule } from "./types"

// The saved key is the refresh token. Access tokens live in memory only. OpenCode writes each chat request; this
// swaps its authorization header for a current access token.

type Session = { access?: string; until: number; refreshToken: string; pending?: Promise<string> }
const sessions = new Map<string, Session>()
// Renew this long before a token runs out.
const EARLY = 60_000

export async function accessToken(context: AdapterContext, now = Date.now()) {
  if (!context.key) throw new Error("Sign in first: see the adapter's README.")
  let session = sessions.get(context.key)
  if (!session) sessions.set(context.key, (session = { until: 0, refreshToken: context.key }))
  const s = session
  if (s.access && now < s.until - EARLY) return s.access
  // one refresh at a time: two at once can void each other's tokens
  return (s.pending ??= refresh(s.refreshToken, context.fetch)
    .then(async (tokens) => {
      s.access = tokens.access_token
      s.until = now + (tokens.expires_in ?? 3600) * 1000
      if (tokens.refresh_token && tokens.refresh_token !== s.refreshToken) {
        s.refreshToken = tokens.refresh_token
        // Sealed over the old one, so it is still there after a restart. The saved key is then this new token, so
        // the session answers to it too.
        sessions.set(s.refreshToken, s)
        await save(context, s.refreshToken)
      }
      return tokens.access_token
    })
    .finally(() => (s.pending = undefined)))
}

async function save(context: AdapterContext, refreshToken: string) {
  const lost = "you may have to sign in again after a restart"
  // (Dibble before 0.9.37 has no saveKey)
  if (!context.saveKey) return context.log(`the sign-in service replaced the refresh token and this Dibble can't save it: ${lost}`)
  // Not saved: the access token just got is still good, so the request goes on.
  await context.saveKey(refreshToken).catch((e: Error) => context.log(`the new refresh token wasn't saved (${e.message}): ${lost}`))
}

export const forget = () => sessions.clear()

export default {
  async listModels(context) {
    const r = await context.fetch(`${context.baseURL}/models`, { redirect: "error", headers: { authorization: `Bearer ${await accessToken(context)}` } })
    if (!r.ok) throw new Error(`The model list answered ${r.status}.`)
    const body = (await r.json()) as { data: Array<{ id: string; context_length?: number }> }
    return body.data.map((m) => ({ id: m.id, context: m.context_length, tools: true }))
  },
  async request(request, context) {
    // OpenCode put the saved key (the refresh token) in this header. It must not reach the API, even when renewing
    // fails. Dibble 0.9.37 sends nothing when request() throws; earlier ones sent the request as it was, so the
    // failure is handled here.
    const { authorization: _saved, ...headers } = request.headers
    try {
      return { headers: { ...headers, authorization: `Bearer ${await accessToken(context)}` } }
    } catch (e) {
      context.log((e as Error).message)
      return { headers }
    }
  },
} satisfies AdapterModule
