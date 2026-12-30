# Example: model discovery

For a provider whose model list is paged or uses its own field names.

    GET /v1/catalogue?page_size=100&page_token=...
    { "items": [{ "model_id": "...", "task": "chat", "limits": { "context_tokens": 128000 },
                  "features": ["tool_calling", "vision"], "price": { "input_per_1m": 1, "output_per_1m": 2 } }],
      "next_page_token": "..." }

The adapter follows the pages (with a limit, and stops if one repeats), leaves out non-chat and retired models, maps
context, output, tools, pictures, thinking and prices, keeps the list five minutes, and uses the last list if the
catalogue is down.

A list that only has different field names needs no code: use `"models": { "kind": "endpoint", "mapping": ... }`.

Test: `bun test test/model-discovery.test.ts`
