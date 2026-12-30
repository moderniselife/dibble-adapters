# Cloudflare Workers AI

Official adapter, maintained by Mojo Layers.

You need your account ID (Cloudflare dashboard) and an API token with **Workers AI Read**. Chats use Cloudflare's
OpenAI-compatible endpoint; the model list, context sizes and tool support come from the account's model search.
Choose a model marked for function calling if the agent is to use tools.

Sources: [OpenAI compatibility](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/),
[model search](https://developers.cloudflare.com/api/resources/ai/subresources/models/methods/list/).
