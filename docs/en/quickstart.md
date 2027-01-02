---
id: quickstart
title: Quickstart
description: Connect an app key from console.agentjarvix.com (or create tenants and agents as a registered platform), send your first request, and verify the webhook.
kind: tutorial
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/en/docs/quickstart/
---

# Quickstart

Follow these steps to go from configuring your credentials to receiving your first signed `WORK_CLOSED` event.

Which path and address apply to you (`$JARVIX_URL` in the examples is the address for your case):

- **Customer with an app's key from `console.agentjarvix.com` (or a page with the Web Channel):** create your account
  and agent at [console.agentjarvix.com](https://console.agentjarvix.com), connect WhatsApp there, and create the app's
  key (`JARVIX_TOKEN`, kept in your app's secrets). Copy the agent's address
  (`https://api.agentjarvix.com/v1/tenants/{externalTenantId}/agents/{externalAgentId}`) from **Connected apps** in the
  panel, set `JARVIX_URL=https://api.agentjarvix.com`, **skip steps 2 and 3**, and go straight to **step 4** (an app key
  granted permission to change the agent also updates settings with `PATCH` on that agent URL; a page reaches `/web/v1/`
  with the access of one person).
- **Platform registered by Jarvix:** use the platform address and credentials that you receive from us. Creating tenants
  and agents over the API (step 2) and every other `/v1/` route outside
  `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/` work only for a registered platform at its platform
  address.

If you use a coding agent (Claude Code, Grok Build / Cursor, Codex, or Lovable), you can also start with the
[one-prompt setup](./coding-agent-skill.md).

## 1. Configure your credentials

Create your account, agent, WhatsApp connection, and app key at [console.agentjarvix.com](https://console.agentjarvix.com)
(or use the platform credentials issued when Jarvix registers your platform):

- **Platform or app key (`JARVIX_TOKEN`):** pass a connected app's key directly in `Authorization: Bearer $JARVIX_TOKEN`
  across the REST API, MCP, and A2A, or authenticate as a platform by exchanging your OAuth 2.0 client credentials for
  a Bearer JWT valid for **10 minutes**. Keep keys only in servers and developer tools—never in browser or page code. A
  revoked app key stops working immediately.
- **Webhook signing secret (`JARVIX_WEBHOOK_SECRET`):** in Standard Webhooks format, used to verify signed notices sent
  to your HTTPS webhook URL.

All `/v1/*` requests authenticate with `Authorization: Bearer $JARVIX_TOKEN`. Platform credentials manage tenants,
agents, and connected apps; a connected app's key reaches only the agents of its tenant that it was granted access to.

## 2. Create a tenant and an agent

**Registered platforms only** (if you created your agent at `console.agentjarvix.com`, skip to step 4). A **tenant**
represents one customer of your platform, and an **agent** is who talks to people for that tenant. Using your platform
credentials, create the tenant first:

```bash
curl -X POST "$JARVIX_URL/v1/tenants" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalTenantId": "northside-fitness",
    "name": "Northside Fitness"
  }'
```

Next, create an agent for that tenant (new agents start in `SETUP` with `answers: "NAMED"` by default) and activate it
with `leaveSetup: true` and `open: true`. Enable the `negotiation` capability so step 4 can pass
`capabilitySettings.negotiation`:

```bash
curl -X POST "$JARVIX_URL/v1/tenants/northside-fitness/agents" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalTenantId": "northside-fitness",
    "externalAgentId": "front-desk",
    "name": "Northside Front Desk",
    "timeZone": "America/New_York",
    "locale": "en-US",
    "answers": "ANYONE",
    "contactHours": [
      { "weekdays": [1, 2, 3, 4, 5], "start": "08:00", "end": "20:00" },
      { "weekdays": [6], "start": "08:00", "end": "12:00" }
    ],
    "capabilities": {
      "negotiation": { "enabled": true }
    }
  }'

curl -X PATCH "$JARVIX_URL/v1/tenants/northside-fitness/agents/front-desk" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalTenantId": "northside-fitness",
    "externalAgentId": "front-desk",
    "leaveSetup": true,
    "open": true
  }'
```

See [Tenants, agents, and apps](./tenants.md) for connected app keys, Knowledge Base sources, Sites, Team Help, and all
agent settings.

## 3. Connect a channel

If you already connected WhatsApp at `console.agentjarvix.com`, skip to step 4. Otherwise, connect the agent's
channel—pair a WhatsApp number via `PUT /v1/tenants/{externalTenantId}/agents/{externalAgentId}/number` (using the
returned QR code or pairing code), or issue a 10-minute Web Channel conversation token via
`POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/web/accesses` so people can chat on your site. See
[Channels](./channels.md) for pairing, sessions, and Web Channel streams.

## 4. Send an objective

Send a request to `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests` with `externalTenantId`,
`externalAgentId`, `goal`, `onBehalfOf`, `approver`, `deadline`, and a `resultSchema` describing the structured data you
want back. The first time you name a person, include `addresses`; `approver` takes only an ID of someone already known
or named in the same request. Pass candidate contacts in `people` (or let the agent discover providers through a
connected service such as `providers`):

```ts
const response = await fetch(
  `${process.env.JARVIX_URL}/v1/tenants/northside-fitness/agents/front-desk/requests`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.JARVIX_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      kind: "OBJECTIVE",
      externalTenantId: "northside-fitness",
      externalAgentId: "front-desk",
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

The response body is `{ work: [...], next: null }`. Sending the same `externalRequestId` again to the same agent returns
the existing work without duplicating it. See [Requests and work](./requests-and-work.md) for mandates, approvals,
changes, and cancellation.

## 5. Verify and handle the webhook

Install `@agentjarvix/sdk` version `0.7.0` (`npm install @agentjarvix/sdk@0.7.0`; requires Node.js 26.15.1 or later, ES
modules; other runtimes can use any Standard Webhooks library). Verify every incoming event against the **raw request
body** before parsing JSON, parse it with `ReceivedOutboxEventSchema`, deduplicate on `notice.id`, and persist the
event **before** answering `200`. Raise Express's default 100 KB body limit (for example `1mb`), because a `413`
response is treated as final without retry:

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
        // notice.externalAgentId identifies the agent; notice.payload.approval.waitingFor says who gives the OK.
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

- [Tenants, agents, and apps](./tenants.md) — connect apps with scoped keys and register Knowledge Base sources, Sites, and Team Help.
- [Webhooks](./webhooks.md) — headers, retry schedule, and 30-day undelivered event history.
- [MCP](./mcp.md) and [A2A](./a2a.md) — integrate each agent with an existing AI stack.
- [Capabilities](./capabilities-overview.md) — enable core capabilities or register your own.
- [Ask Jarvix from your coding agent](./coding-agent-skill.md#ask-jarvix-from-your-coding-agent) — a block for your
  `AGENTS.md` or `CLAUDE.md`, so your coding agent opens requests and bug reports.
