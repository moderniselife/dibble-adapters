# Google AI Studio (Gemini)

Official adapter, maintained by Mojo Layers.

Paste a key from [Google AI Studio](https://aistudio.google.com/apikey). Chats use Gemini's OpenAI-compatible
endpoint. The model list comes from Gemini's own `models` endpoint, with each model's context and output limits.
Embedding, image, speech and live models are left out.

For Gemini inside a Google Cloud project, use the built-in Vertex AI provider instead.

Sources: [OpenAI compatibility](https://ai.google.dev/gemini-api/docs/openai),
[models](https://ai.google.dev/api/models), [API keys](https://ai.google.dev/gemini-api/docs/api-key).
