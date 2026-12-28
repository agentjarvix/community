---
id: quickstart
title: Quickstart
description: Create your account, configure your application key, create a tenant, connect a channel, send your first request, and verify the webhook.
kind: tutorial
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/en/docs/quickstart/
---

# Quickstart

Follow these steps to go from creating your account to receiving your first signed `WORK_CLOSED` event from
`https://api.agentjarvix.com`.

If you use a coding agent (Claude Code, Grok Build / Cursor, Codex, or Lovable), you can also start with the
[one-prompt setup](./coding-agent-skill.md).

## 1. Create an account

Create your account on [agentjarvix.com](https://agentjarvix.com/en/developers) to receive your application credentials:

- Your **application key** (pass it directly as `JARVIX_TOKEN` in `Authorization: Bearer $JARVIX_TOKEN` across the
  REST API, MCP, and A2A). Keep the key only in servers and developer tools—never in browser or page code. A revoked
  key stops working in up to 10 minutes.
- If you prefer short-lived credentials, you can optionally exchange the key at the OAuth 2.0 token endpoint for a
  Bearer JWT valid for **10 minutes** and renew it before expiry.
- Your webhook signing secret (`JARVIX_WEBHOOK_SECRET`, in Standard Webhooks format) and webhook destination settings.

All `/v1/*` requests authenticate with `Authorization: Bearer $JARVIX_TOKEN`, scoped only to your application's
tenants.

## 2. Create your first tenant

Each customer of your application is a separate tenant with its own contacts, conversations, memory, and settings.
Enable the `negotiation` capability on the tenant so step 4 can pass `capabilitySettings.negotiation`:

```bash
curl -X POST https://api.agentjarvix.com/v1/tenants \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalTenantId": "northside-fitness",
    "name": "Northside Fitness",
    "timeZone": "America/New_York",
    "locale": "en-US",
    "contactHours": [
      { "weekdays": [1, 2, 3, 4, 5], "start": "08:00", "end": "20:00" },
      { "weekdays": [6], "start": "08:00", "end": "12:00" }
    ],
    "capabilities": {
      "negotiation": { "enabled": true }
    }
  }'
```

See [Tenants](./tenants.md) for all tenant settings, including personality, groups, and capabilities.

## 3. Connect a channel

Connect your tenant's channel—WhatsApp (Official or Web), Telegram, Microsoft Teams, Slack, or Discord—as part of
tenant setup. For WhatsApp Web, pair the number with a QR code or pairing code; for WhatsApp Official and bot
channels, connect with the channel's credentials. See [Channels](./channels.md) for how pairing and sessions work.

## 4. Send an objective

Send a request with a `goal`, `onBehalfOf`, `approver`, `deadline`, and a `resultSchema` describing the structured
data you want back. The first time you name a person, include `addresses`; `approver` takes only an ID of someone
already known or named in the same request. Because this sample omits `people`, discovering painters requires a
connected service (such as `providers`), or you can list candidate contacts directly in `people`:

```ts
const response = await fetch(
  "https://api.agentjarvix.com/v1/tenants/northside-fitness/requests",
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.JARVIX_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      kind: "OBJECTIVE",
      externalTenantId: "northside-fitness",
      externalRequestId: "storefront-painting",
      goal: "Get three quotes to paint the storefront by Friday",
      onBehalfOf: {
        externalPersonId: "gym-owner",
        name: "Dana Reed",
        addresses: [{ channel: "WHATSAPP", address: "+12125550199" }],
      },
      approver: { externalPersonId: "gym-owner" },
      capabilitySettings: { negotiation: { limits: "Up to $3,000" } },
      deadline: "2027-01-08T18:00:00-05:00",
      resultSchema: {
        type: "object",
        properties: {
          quotes: {
            type: "array",
            items: {
              type: "object",
              properties: {
                provider: { type: "string" },
                price: { type: "number" },
                startDate: { type: "string" },
              },
              required: ["provider", "price"],
            },
          },
        },
        required: ["quotes"],
      },
    }),
  },
);

const { work } = await response.json(); // work[0].workId, work[0].status === "OPEN"
```

The response body is `{ work: [...], next: null }`. Sending the same `externalRequestId` again returns the existing
work without duplicating it. See [Requests and work](./requests-and-work.md) for mandates, approvals, changes, and
cancellation.

## 5. Verify and handle the webhook

Install the SDK with `npm install @agentjarvix/sdk` (requires Node.js 26.15.1 or later, ES modules; other runtimes
can use any Standard Webhooks library). Verify every incoming event against the **raw request body** before parsing
JSON, parse it with `ReceivedOutboxEventSchema`, deduplicate on `notice.id`, and persist the event **before**
answering `200`. Raise Express's default 100 KB body limit (for example `1mb`), because a `413` response is treated as
final without retry:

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

## Next steps

- [Webhooks](./webhooks.md) — headers, retry schedule, and 30-day event history.
- [MCP](./mcp.md) and [A2A](./a2a.md) — integrate Jarvix with an existing AI agent.
- [Capabilities](./capabilities-overview.md) — enable core capabilities or register your own.
- [Ask Jarvix from your coding agent](./coding-agent-skill.md#ask-jarvix-from-your-coding-agent) — a block for your
  `AGENTS.md` or `CLAUDE.md`, so your coding agent opens requests and bug reports.
