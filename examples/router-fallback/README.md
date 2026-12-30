# Example: router with failover

One provider in Dibble, several upstreams behind it. Edit `routes.ts`: each model name lists the upstreams that
serve it, in order.

- It moves to the next upstream when one cannot be reached, is too slow to answer, or answers 401, 403, 404, 408,
  429 or 5xx. A 400 is the request's fault and is reported at once.
- It only moves on before an answer starts.
- An upstream that just failed is tried last for 30 seconds.
- Dibble keeps one key per provider, so type them together: `primary=KEY1,backup=KEY2`. Each upstream is sent its
  own key and no other.

Test: `bun test test/router-fallback.test.ts`
