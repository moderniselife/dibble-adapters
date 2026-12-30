# Example: OAuth device sign-in

A provider with no API keys, only OAuth.

1. Set `ISSUER`, `CLIENT_ID` and `SCOPE` in `oauth.ts`, and `baseURL` in `adapter.json`.
2. `bun login.ts` shows a code to enter in a browser, then prints a refresh token.
3. Add the provider in Dibble and paste the refresh token as its key. Dibble seals it in its vault.

The adapter gets access tokens with it, keeps them in memory, renews them a minute early (one renewal at a time) and
puts them on each request.

If your sign-in service replaces the refresh token on every use, the adapter saves the new one over the old with
`context.saveKey`, so you stay signed in after a restart. That needs Dibble 0.9.37 or later; on an earlier one the new
token is kept in memory only.

Test: `bun test test/oauth-device-code.test.ts`
