# Example: custom endpoint

For a provider whose API is not OpenAI's or Anthropic's. The adapter is the transport: an AI SDK `LanguageModelV3`
with its own request, answer and stream, including tool calls.

The imaginary API:

    GET  /v2/models
    POST /v2/models/{model}/generate
    { "instructions": "...", "turns": [{ "speaker": "human", "text": "..." }],
      "functions": [{ "name": "...", "arguments_schema": {} }], "limits": {}, "stream": true }

    answer:  { "candidate": { "parts": [...], "stop_reason": "done" }, "usage": { "prompt": 9, "completion": 3 } }
    stream:  one JSON object a line: {"chunk": {"parts": [...]}} ... {"final": {"stop_reason": "calls", "usage": {}}}

Test (from the repository's root): `bun test test/custom-endpoint.test.ts`

Try it: change `baseURL` in `adapter.json`, then `dibble adapter install examples/custom-endpoint`.
