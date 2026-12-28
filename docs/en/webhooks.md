---
id: webhooks
title: Webhooks
description: Receive signed Standard Webhooks events such as WORK_CLOSED and APPROVAL_REQUESTED, verify signatures, and fetch missed events.
kind: guide
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/en/docs/webhooks/
---

# Webhooks

Jarvix delivers signed notices to your application's webhook endpoint in the open **Standard Webhooks** format. Work
events arrive in order within each piece of work, retry automatically if your endpoint is unavailable, and undelivered
events remain queryable for 30 days.

## Example `WORK_CLOSED` payload

```json
{
  "event": "WORK_CLOSED",
  "workId": "0193f1a2-7c4e-7b1d-9a5e-3f2b8c6d4e10",
  "payload": {
    "work": {
      "status": "CLOSED",
      "outcome": {
        "result": "RESOLVED",
        "evidence": { "type": "PARTICIPANT_CONFIRMATION" },
        "data": {
          "quotes": [
            { "provider": "Brightline Painting", "price": 2400, "startDate": "2027-01-04" },
            { "provider": "Hudson Coatings", "price": 2850, "startDate": "2027-01-06" },
            { "provider": "Main Street Painters", "price": 2990, "startDate": "2027-01-11" }
          ]
        }
      }
    }
  }
}
```

Every event envelope also includes `id` (UUIDv7), `externalTenantId`, `externalRequestId` (`null` when started in a
chat or for tenant events), `sequence` (monotonically increasing per work; `null` for tenant events), and `createdAt`
(UTC ISO timestamp).

## Verify signatures with `@agentjarvix/sdk/webhook`

Install the SDK with `npm install @agentjarvix/sdk` (requires Node.js 26.15.1 or later, ES modules). Always verify the
signature against the **raw request body** before parsing JSON, then parse the verified payload with
`ReceivedOutboxEventSchema`. `verifyWebhook` throws `WebhookRefused` on tampered payloads and deliveries older than
five minutes. In other languages or runtimes, use any Standard Webhooks library or verify HMAC-SHA256 directly over
`webhook-id + "." + webhook-timestamp + "." + rawBody` using the base64-decoded secret (without the `whsec_` prefix).
Save the event **before** returning `200`, and raise Express's default 100 KB limit (for example `1mb`), because a `413`
response is treated as final without retry.

```ts
import { ReceivedOutboxEventSchema } from "@agentjarvix/sdk/contract";
import { verifyWebhook } from "@agentjarvix/sdk/webhook";

const secret = process.env.JARVIX_WEBHOOK_SECRET;
if (!secret) throw new Error("Missing JARVIX_WEBHOOK_SECRET");

// Standard Webhooks: verify the signature against the raw body before parsing the JSON.
app.post(
  "/webhooks/jarvix",
  express.text({ type: "application/json", limit: "1mb" }),
  async (req, res) => {
    const notice = ReceivedOutboxEventSchema.parse(
      verifyWebhook({
        headers: Object.fromEntries(
          Object.entries(req.headers).map(([name, value]) => [name, String(value)]),
        ),
        body: req.body,
        secret,
      }),
    );
    // The same event can arrive twice: persist and deduplicate on notice.id before answering 200.
    await recordNoticeIfNew(notice);

    switch (notice.event) {
      case "APPROVAL_REQUESTED":
        // notice.payload.approval.waitingFor says whose OK Jarvix is waiting for.
        break;
      case "WORK_CLOSED": {
        // Also arrives when the work fails or is canceled.
        const { outcome } = notice.payload.work;
        if (outcome?.result === "RESOLVED") await saveQuotes(notice.workId, outcome.data);
        break;
      }
    }

    res.sendStatus(200);
  },
);
```

## Headers and secret rotation

Every delivery includes three Standard Webhooks headers:

- `webhook-id` — the event's `id`, unchanged across retries.
- `webhook-timestamp` — Unix timestamp in seconds for this delivery attempt.
- `webhook-signature` — one or more space-separated signatures (two during secret rotation).

Secrets are 24–64 base64-encoded bytes, with or without the `whsec_` prefix.

## Ordering, retries, and undelivered events

- **Ordering:** Events for the same `workId` carry an increasing `sequence` and are delivered in order. Gaps in
  `sequence` can appear when a person is erased (events about that person are deleted). Tenant-level events (such as
  `PERSON_ERASED`) have `sequence: null` and never block work events.
- **Delivery rules and retries:** The webhook URL must be public HTTPS, redirects are not followed, each attempt times
  out after **15 seconds**, and only `2xx` counts as delivered. A `4xx` response other than `408` or `429` is **final**
  with no retry (the event remains available through `GET /events`). For retryable failures (`5xx`, `408`, `429`, or
  timeouts), Jarvix makes **8 attempts over roughly 28 hours**: immediate, then after `5 s`, `5 min`, `30 min`, `2 h`,
  `5 h`, `10 h`, and `10 h`.
- **Idempotency:** At-least-once delivery means an event can arrive twice. Persist and deduplicate on `notice.id`
  before returning `200`.
- **Undelivered event catch-up:** `GET /v1/tenants/{externalTenantId}/events` (optional `workId` and `after` cursor)
  returns **only events that were not delivered**, retained for up to **30 days** (or the tenant's `retentionDays` if
  shorter). Delivered events are not returned by this endpoint.

## Next steps

- Inspect all 17 event types and payloads in the [Events reference](./events-reference.md).
- Connect over [MCP](./mcp.md) or [A2A](./a2a.md) to combine webhooks with agent protocols.
