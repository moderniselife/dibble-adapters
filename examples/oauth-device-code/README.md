# Example: OAuth device sign-in

A provider with no API keys, only OAuth.

1. Set `ISSUER`, `CLIENT_ID` and `SCOPE` in `oauth.ts`, and `baseURL` in `adapter.json`.
2. `bun login.ts` shows a code to enter in a browser, then prints a refresh token.
3. Add the provider in Dibble and paste the refresh token as its key. Dibble seals it in its vault.

The adapter gets access tokens with it, keeps them in memory, renews them a minute early (one renewal at a time) and
puts them on each request.

Limit: an adapter can read its saved key but cannot write it. If your sign-in service replaces the refresh token on
every use, the new one is kept in memory only and you have to sign in again after Dibble restarts. Turn rotation off
for this client if you can.

Test: `bun test test/oauth-device-code.test.ts`
