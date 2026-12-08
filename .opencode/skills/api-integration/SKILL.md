---
name: API Integration
description: Integrate third-party and internal APIs safely: auth, timeouts, retries, validation, fallbacks, secrets and observability.
---

# API Integration

Use this for any external service, AI provider, payment, maps, email or webhook.

## Inputs

- Provider docs, auth model, rate limits, pricing/free tier.
- Environment variable names (never values).
- Internal API contract and error envelope.

## Workflow

1. **Read the provider's auth and limits.** Record: auth type, token lifetime, scopes, rate limit, payload limit, timeout guidance, sandbox availability.
2. **Create an adapter.** One module owns the vendor. Export typed functions. Never leak vendor payloads into domain code.
3. **Configure secrets.** Server-side env vars only. Add names to `.env.example` with empty values. Never commit or log values.
4. **Implement the call:**
   - timeout (e.g. 8s) with `AbortController`
   - bounded retry for idempotent 429/5xx, with jitter
   - validation of the response shape
   - typed error mapping
5. **Define failure behaviour.** What does the user see when the provider is down, slow, rate-limited or returns invalid data? Provide a fixture/fallback if the demo depends on it.
6. **Handle webhooks.** Verify signatures, enforce idempotency, return 2xx quickly, process asynchronously if needed.
7. **Add observability.** Log request id, provider, latency, status and a redacted error. Never log tokens or full payloads with PII.
8. **Test the seams.** Success, timeout, 429, 5xx, invalid JSON, missing auth.

## Adapter shape

```ts
type Result<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string; retryable: boolean } };

export async function callProvider(input: Input): Promise<Result<Output>> {
  // validate input, set timeout, call, validate output, map errors
}
```

## Verification

- [ ] Real call succeeded, or live mode is marked BLOCKED with the exact missing variable.
- [ ] Timeout path returns a handled error within the limit.
- [ ] 429/5xx path retries a bounded number of times then falls back.
- [ ] Invalid response does not crash the app.
- [ ] No secret appears in code, logs, client bundle or error response.
- [ ] Rate limit and cost are documented.
- [ ] Webhook (if any) verifies signature and is idempotent.

## Anti-patterns

- Calling the provider directly from many places.
- Trusting `response.ok` only and skipping payload validation.
- Infinite retries or retries on non-idempotent writes.
- Putting a secret in `NEXT_PUBLIC_*`.
- Building the demo on a sandbox that behaves differently from production without documenting it.
