---
id: webhooks
title: Webhooks
description: Receive signed Standard Webhooks events such as WORK_CLOSED and APPROVAL_REQUESTED, verify signatures, and fetch missed events.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/en/docs/webhooks/
---

# Webhooks

Jarvix delivers signed notices to your platform's or connected app's webhook endpoint in the open **Standard Webhooks**
format. Work events arrive in order within each piece of work, retry automatically if your endpoint is unavailable, and
undelivered events remain queryable for up to 30 days.

## Example `WORK_CLOSED` payload

```json
{
  "id": "019420a0-4e18-7a21-8c34-9b1f0d2e3c45",
  "event": "WORK_CLOSED",
  "externalTenantId": "northside-fitness",
  "externalAgentId": "front-desk",
  "workId": "0193f1a2-7c4e-7b1d-9a5e-3f2b8c6d4e10",
  "externalRequestId": "storefront-painting",
  "sequence": 4,
  "createdAt": "2027-01-01T14:20:00.000Z",
  "payload": {
    "forWhom": {
      "person": { "externalPersonId": "gym-owner" }
    },
    "work": {
      "workId": "0193f1a2-7c4e-7b1d-9a5e-3f2b8c6d4e10",
      "externalRequestId": "storefront-painting",
      "kind": "OBJECTIVE",
      "status": "CLOSED",
      "waitingFor": null,
      "goal": "Get three quotes to paint the storefront by Friday",
      "mergedIntoWorkId": null,
      "participants": [],
      "approvals": [],
      "outcome": {
        "result": "RESOLVED",
        "summary": "Collected three storefront painting quotes.",
        "evidence": "PARTICIPANT_CONFIRMATION",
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

Every event envelope includes `id` (UUIDv7), `externalTenantId`, `externalAgentId` (present on every work and agent
event; omitted only on `APP_TRIED`), `workId` (UUIDv7 on work events; `null` otherwise), `externalRequestId` (`null`
when started in chat or on non-work events), `sequence` (monotonically increasing per work; `null` on non-work events),
and `createdAt` (UTC ISO timestamp).

A connected app receives notices for the work it requested on its granted agents—and, when its grant has
`receivesUnrequested: true`, also notices for work and questions started in chat without an app request. The platform
receives notices across its tenants' agents.

## Verify signatures with `@agentjarvix/sdk/webhook`

Install `@agentjarvix/sdk` (`npm install @agentjarvix/sdk@0.5.0`, Node.js 26.15.1 or later, ES modules). Always verify
the signature against the **raw request body** before parsing JSON, then parse the verified payload with
`ReceivedOutboxEventSchema`. `verifyWebhook` throws `WebhookRefused` on tampered payloads and deliveries older than five
minutes. In other languages or runtimes, use any Standard Webhooks library or verify HMAC-SHA256 directly over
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
        // notice.externalAgentId names the agent; notice.payload.approval.waitingFor says who gives the OK.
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
- `webhook-signature` — one or more space-separated signatures (two while rotating a connected app's webhook secret via
  `POST /v1/tenants/{externalTenantId}/apps/{appId}/webhook-secret/replace` with `daysTogether`: `1`, `7`, or `30`).

Secrets are 24–64 base64-encoded bytes, with or without the `whsec_` prefix.

## Ordering, retries, and undelivered events

- **Ordering:** Events for the same `workId` carry an increasing `sequence` and are delivered in order. Gaps in
  `sequence` can appear when a person is erased (events about that person are deleted). Agent-level and app-level events
  (such as `PERSON_ERASED` or `APP_TRIED`) have `sequence: null` and never block work events.
- **Delivery rules and retries:** The webhook URL must be public HTTPS, redirects are not followed, each attempt times
  out after **15 seconds**, and only `2xx` counts as delivered. A `4xx` response other than `408` or `429` is **final**
  with no retry (the event remains available through `GET .../events`). For retryable failures (`5xx`, `408`, `429`, or
  timeouts), Jarvix makes **8 attempts over roughly 28 hours**: immediate, then after `5 s`, `5 min`, `30 min`, `2 h`,
  `5 h`, `10 h`, and `10 h`.
- **Idempotency:** At-least-once delivery means an event can arrive twice. Persist and deduplicate on `notice.id`
  before returning `200`.
- **Undelivered event catch-up:** `GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/events` (optional
  `workId` and `after` cursor; also available when an app configures `webhookUrl: null` to fetch notices instead of
  receiving pushes) returns **only events that were not delivered**, retained for up to **30 days** (or the agent's
  `retentionDays` if shorter). Platforms can also test a connected app's webhook (`POST .../apps/{appId}/try`), inspect
  recent delivery status (`GET .../apps/{appId}/notices`, without conversation text), and retry failed notices
  (`POST .../apps/{appId}/notices/retry`).

## Next steps

- Inspect all 23 event types and payloads in the [Events reference](./events-reference.md).
- Connect over [MCP](./mcp.md) or [A2A](./a2a.md) to combine webhooks with agent protocols.
