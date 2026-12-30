# Runpod Serverless (vLLM)

Official adapter, maintained by Mojo Layers. For a Serverless endpoint running Runpod's vLLM worker. To rent a whole
GPU that Dibble starts and stops for you, use the built-in Runpod (cloud GPU) provider instead.

Give the endpoint ID and your Runpod API key. Tool calls depend on the model and on vLLM's support for it. A cold
endpoint can take longer to answer than Dibble waits when adding it: keep one worker active for that first step, or
try again once it is warm.

Source: [OpenAI compatibility](https://docs.runpod.io/serverless/vllm/openai-compatibility).
