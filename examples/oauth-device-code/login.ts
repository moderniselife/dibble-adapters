// Run this once to sign in: bun login.ts. It prints the refresh token to paste as the provider's key.
import { deviceSignIn } from "./oauth"

if (import.meta.main) {
  const tokens = await deviceSignIn((d) => console.log(`Open ${d.verification_uri} and enter ${d.user_code}`))
  if (!tokens.refresh_token) throw new Error("No refresh token came back: ask for the offline_access scope.")
  console.log("\nSigned in. Paste this as the key in Dibble, then clear your terminal. Treat it like a password:\n")
  console.log(tokens.refresh_token)
}
