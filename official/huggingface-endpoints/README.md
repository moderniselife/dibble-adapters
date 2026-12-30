# Hugging Face Inference Endpoints

Official adapter, maintained by Mojo Layers. For dedicated endpoints you deploy yourself. Hugging Face's serverless
Inference Providers is already in Dibble, from OpenCode's catalogue.

Your endpoint's address looks like `https://<id>.<region>.<cloud>.endpoints.huggingface.cloud`: give those three
parts, a Hugging Face token and the model name your endpoint's own page shows in its code sample. Dibble does not
check the connection when you add it, so send a first message to try it. A paused or scaled-to-zero endpoint takes a
while to wake.

Source: [Inference Endpoints chat tutorial](https://huggingface.co/docs/inference-endpoints/tutorials/chat_bot).
