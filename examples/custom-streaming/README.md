# Example: custom streaming

Server-sent events with the provider's own names, turned into the AI SDK's stream parts: text, reasoning, tool calls
whose arguments arrive in pieces, errors, and cancellation.

    POST /jobs                 events: job, thought, token, call.open, call.args, call.close, usage, done, problem
    POST /jobs/{id}/cancel     stops the job on the provider's side
    GET  /account              proves the key

When Dibble stops a reply, the adapter closes the connection and calls `cancel`, so the job does not run on.
For newline-delimited JSON instead of server-sent events, see `../custom-endpoint`.

Test: `bun test test/custom-streaming.test.ts`
