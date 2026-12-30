# Example: mock and echo

Models that run offline, for trying Dibble or testing without a provider.

- `echo` repeats your message. `/tool read {"path":"a.txt"}` makes it call that tool, then report the result.
- `scripted` plays a JSON list of replies from the provider's settings:
  `[{"tool":"read","input":{"path":"a.txt"}},{"text":"Done."},{"error":"overloaded"}]`

For adapter authors:

- `createMockModel(replies)` in `adapter.ts` is an AI SDK model that records what it was asked.
- `testing.ts` has `mockContext(routes)`, an adapter context with a fake `fetch`, and `chunked()` for cut-up
  streams. Copy it beside your tests; the tests in this repository use it.

Test: `bun test test/mock-echo.test.ts`
