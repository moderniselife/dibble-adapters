# Example: URL templates

No code. For clouds that put the region, project and deployment in the address (the shape Azure and Vertex use).

- `{region}`, `{project}` and `{deployment}` are filled from `fields`. A value may hold letters, numbers, `-` and `_`
  only, so it cannot change the host or path.
- The domain (`example.com` here) is written out: a blank cannot choose where the key goes.
- `auth.header` sends the key in `api-key` instead of `Authorization`.
- `headers` adds fixed headers every request needs.
- `"models": { "kind": "typed" }`: the person types the deployment's model name.

An address cannot carry a query string such as `?api-version=...`. A provider that insists on one needs a code
adapter with a `request()` that adds it.

Being data only, it can also go in `adapters/` and work on the iPhone.

Test: `bun test test/url-templates.test.ts`
