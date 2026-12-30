# Dibble adapters

Model provider adapters for [Dibble](https://dibble.mojolayers.com). Add your provider with a pull request: once it is
merged and the index is signed, it shows up in Dibble under Settings > Models > Add a provider.

## What is here

| Path | What |
| --- | --- |
| `adapters/<id>/` | A provider described in data: `adapter.json` and `logo.svg`. No code. |
| `entries/<id>.json` | A code adapter someone publishes elsewhere (or in `code/`): where it is, its version and the digest it must have. |
| `code/<id>/` | Source of code adapters kept in this repository. |
| `official/<id>/` | Adapters Mojo Layers maintains. The index names them in `official`. |
| `examples/` | Adapters to copy, one for each thing an adapter can do. |
| `builtin/` | The adapters Dibble ships with, for reference. Changing them happens in Dibble. |
| `sdk/types.ts` | What a code adapter exports. |
| `index/` | The file Dibble reads, and its signature. Built and signed by the maintainer. |

## Examples

| Folder | Shows |
| --- | --- |
| `examples/custom-endpoint` | An API that isn't OpenAI's: own paths, request, answer and stream, with tool calls. |
| `examples/custom-streaming` | Server-sent events with the provider's own names, reasoning, and cancellation. |
| `examples/oauth-device-code` | Device-code sign-in and renewing access tokens. |
| `examples/model-discovery` | A paged model list, the provider's fields mapped to capabilities, caching. |
| `examples/url-templates` | No code: region, project and deployment in the address, extra headers. |
| `examples/local-server` | Starting a local model server on demand and stopping it when idle. |
| `examples/router-fallback` | One provider over several upstreams, with failover. |
| `examples/mock-echo` | Offline models for testing, and helpers for adapter authors' tests. |
| `examples/signed-requests` | Signing each request and listing models your own way. |

Test everything (tests, type check, packing into `dist/`, checks):

```sh
bun install
bun run test
```

One thing to know when writing code: a packed adapter may import Node's modules only if the packed file keeps the
`node:` prefix, which Dibble's packer currently drops. Use Bun's own calls (`Bun.spawn`, `Bun.serve`) and web
standards.

## Official adapters

| Adapter | What |
| --- | --- |
| `official/workers-ai` | Cloudflare Workers AI. |
| `official/google-ai-studio` | Gemini with a Google AI Studio key. |
| `official/huggingface-endpoints` | Your own dedicated Hugging Face Inference Endpoint. |
| `official/runpod-serverless` | Your own vLLM worker on Runpod Serverless. |

A change to an official code adapter needs a new version and a new entry: commit and push the folder, then run
`bun scripts/official.mjs <that commit>` and commit `entries/`.

## Add a provider (data only)

Make `adapters/<id>/adapter.json`:

```json
{
  "format": 1,
  "id": "my-provider",
  "name": "My Provider",
  "description": "One plain sentence.",
  "version": "1.0.0",
  "publisher": "you",
  "logo": "logo.svg",
  "category": "api",
  "protocol": "openai",
  "baseURL": "https://api.example.com/v1",
  "keyURL": "https://example.com/keys",
  "auth": { "kind": "key" },
  "models": { "kind": "endpoint" }
}
```

- `protocol`: `openai` or `anthropic`, the API your provider speaks.
- `models`: `endpoint` (read from `GET <baseURL>/models`, with a `mapping` when field names differ), `static` (listed
  in the manifest) or `typed` (the person types the names).
- `auth`: `key`, `header` (with `header`, the header's name) or `none`.
- The address must be public `https`. Blanks such as `{region}` need a matching entry in `fields`, and can't choose the
  domain.
- `logo.svg`: under 32 KB, no scripts, links, styles or outside files.

## Add a code adapter

For a provider that needs more: request signing, an unusual model list, or an API that is neither OpenAI's nor
Anthropic's.

```sh
dibble adapter new "My Provider"       # add --transport for your own API
dibble adapter install my-provider     # try it; edits are picked up
dibble adapter pack my-provider        # makes my-provider-0.1.0.dpa and prints its digest
```

A `.dpa` (Dibble Provider Adapter) is a zip with `adapter.json`, the logo, the code bundled into one JavaScript file,
an optional `README.md`, `checksums.json` and an optional `signature.json`. It holds no `node_modules` and runs no
install scripts. `dibble adapter pack --sign key.pem` signs it with your Ed25519 key.

Attach the `.dpa` to a release, then add `entries/<id>.json`:

```json
{
  "id": "my-provider",
  "name": "My Provider",
  "description": "One plain sentence.",
  "publisher": "you",
  "version": "1.0.0",
  "source": "https://github.com/you/repo/releases/download/v1.0.0/my-provider-1.0.0.dpa",
  "digest": "sha256-...",
  "logo": { "mark": "My", "color": "#4f46e5" }
}
```

`source` may also be `npm:name@1.0.0`, or a git address at a full commit (`https://...#<40 characters>:folder`).

Listing a code adapter never runs it. A person must choose it, read who published it and what it can access, and say
they trust it. Code adapters run inside Dibble with the person's own access, so they are not sandboxed. They don't run
on the iPhone.

## Pull request rules

- One provider per pull request.
- You publish it, or the provider's API is public and you say where its docs are.
- No keys, tokens, customer names or private addresses.
- A logo you have the right to use.
- Code is readable: a `.dpa` comes with its source. Minified or obfuscated code is refused.
- A new version of a code entry is a new pull request with a new digest.

## Review checklist

- [ ] CI is green (`bun scripts/validate.mjs`).
- [ ] The address belongs to the provider named. Check the domain against their documentation.
- [ ] The id and name don't imitate another provider.
- [ ] Code: read all of it. It contacts only the hosts in `permissions`; it reads no files and no environment; it
      starts no programs; no `eval`, downloaded code or hidden payloads.
- [ ] Code: the published package matches the source (`dibble adapter pack` gives the same digest).

## Publishing (maintainer)

```sh
bun scripts/build.mjs                                            # writes index/index.json, raising serial
node scripts/sign.mjs sign <key file> index/index.json           # on the computer that holds the key
node scripts/sign.mjs verify <public key> index/index.json
```

Sign the file exactly as committed (LF line endings).

Then copy `index/index.json` and `index/index.json.sig` into Dibble's `packages/dibble/reach/site/providers/` and merge:
Dibble reads `https://dibble.mojolayers.com/providers/index.json`. It refuses a file whose signature doesn't match, or
whose serial is lower than one it has seen.

The private key is kept off GitHub. Signing in CI (the key as an Actions secret, restricted to `main`) is a later
option that the maintainer would have to choose.
