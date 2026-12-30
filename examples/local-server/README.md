# Example: local server launcher

Starts a model server on this computer when it is needed and stops it when idle. Written for llama.cpp's
`llama-server` (`--model`, `--host`, `--port`, `GET /health`, `GET /v1/models`); change the arguments in `ensure()`
for another server.

- The server is started without a shell and listens on 127.0.0.1 only.
- A server already answering on the port is used as it is and never stopped.
- Chats go through a relay inside the adapter, so the idle clock starts when the last answer ends, not when it began.
- Dibble gives the connection test 20 seconds. If your model takes longer to load, add the provider again once the
  server is up.

This adapter starts a program, which an adapter listed in the marketplace must not do (see the review checklist).
Keep it for your own machine.

Test: `bun test test/local-server.test.ts`
