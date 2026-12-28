---
id: a2a
title: A2A
description: Discover a tenant's Agent Card and delegate human-facing work to Jarvix from an existing AI agent over A2A.
kind: guide
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/en/docs/a2a/
---

# A2A

If you already have an AI agent, the open **Agent-to-Agent (A2A)** protocol lets you keep your agent and delegate
human-facing conversations to Jarvix. Each tenant exposes an A2A Agent Card and a JSON-RPC task endpoint where every
task maps directly to a piece of Jarvix work.

## Discover a tenant's Agent Card

Each tenant exposes its own A2A Agent Card at:

```bash
curl https://api.agentjarvix.com/v1/tenants/northside-fitness/a2a/.well-known/agent-card.json \
  -H "Authorization: Bearer $JARVIX_TOKEN"
```

The card advertises:

- **Name:** `Jarvix Runtime`
- **Transport:** JSON-RPC at `https://api.agentjarvix.com/v1/tenants/{externalTenantId}/a2a`
- **Authentication:** `Authorization: Bearer $JARVIX_TOKEN`—use your application key directly in servers and tools
  (never in browser/page code; a revoked key stops working in up to 10 minutes), or exchange it for a short-lived
  10-minute OAuth Bearer JWT.
- **Skill:** `work` (`application/json` input; `application/json` and `text/plain` output)

## When to use A2A vs REST or MCP

| Protocol | Best fit |
| --- | --- |
| **REST + webhooks** | Backend services sending structured requests and handling `WORK_CLOSED` asynchronously. |
| **MCP** | Calling Jarvix as a per-tenant tool server and letting Runtime call your app's tools or Jarvix Services. |
| **A2A** | Agent-to-agent delegation where your orchestrator hands off human conversations to Jarvix over JSON-RPC. |

Every piece of work opened via A2A, MCP, or REST remains visible under `GET /v1/tenants/{externalTenantId}/work` and
emits the same [webhook events](./events-reference.md).

## Next steps

- Review [MCP](./mcp.md) for tool-level integration.
- See every HTTP, MCP, and A2A route in the [API reference](./api-reference.md).
