---
id: a2a
title: A2A
description: Discover an agent's A2A Agent Card and delegate human-facing work to Jarvix from an existing AI agent over JSON-RPC.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/en/docs/a2a/
---

# A2A

If you already have an AI agent, the open **Agent-to-Agent (A2A)** protocol lets you keep your orchestrator and delegate
human-facing conversations to Jarvix. Each agent of a tenant exposes an A2A Agent Card and a JSON-RPC task endpoint
where every task maps directly to a piece of Jarvix work.

## Discover an agent's Agent Card

Each agent exposes its own A2A Agent Card at:

```bash
curl "$JARVIX_URL/v1/tenants/northside-fitness/agents/front-desk/a2a/.well-known/agent-card.json" \
  -H "Authorization: Bearer $JARVIX_TOKEN"
```

The card advertises:

- **Name:** `Jarvix Runtime`
- **Transport:** JSON-RPC at `POST $JARVIX_URL/v1/tenants/{externalTenantId}/agents/{externalAgentId}/a2a` (every `POST`
  must include `A2A-Version: 1.0`; without it, the call counts as version `0.3` and is refused as an unsupported
  version)
- **Authentication:** `Authorization: Bearer $JARVIX_TOKEN`—use a connected app's key directly in servers and tools
  (never in browser or page code; a revoked key stops working immediately), or use a short-lived 10-minute OAuth Bearer
  JWT.
- **Skill:** one skill, `work` ("Work with people")
- **Input mode:** `application/json`
- **Output modes:** `application/json` and `text/plain`
- **Capabilities:** no streaming (`streaming: false`), no push notifications (`pushNotifications: false`), and no
  extended Agent Card (`extendedAgentCard: false`)

## How tasks map to work

- **Structured JSON data part:** Every `SendMessage` call must carry a single `application/json` data part. Plain-text
  messages are refused. Because the URL already names `{externalTenantId}` and `{externalAgentId}`, you may omit them or
  match the URL path. Without a `taskId`, send a `Request` matching `@agentjarvix/sdk/contract` to start work (a `FACT`
  or `MESSAGE` that opens no work returns a message without a task). With an existing `taskId`, send the matching API
  call fields for that work: answer a question (`questionId`), confirm an objective (`confirmed`), name an approver
  (`approvalId`), or change the request.
- **Immediate answer, async updates via webhook:** Jarvix does not stream or send A2A push notifications. Every
  JSON-RPC call returns immediately, while ongoing progress and `WORK_CLOSED` arrive at your platform's or app's
  [webhook](./webhooks.md).
- **Listing and reading tasks:** `ListTasks` returns **only work in progress** (open tasks). To read a closed task,
  call `GetTask` with its task ID (`workId`). `CancelTask` cancels an open request-backed work.
- **Error handling:** A domain refusal is a JSON-RPC error whose `message` contains the REST API's refusal JSON as a
  string: parse it and check its `error` field.

## When to use A2A vs REST or MCP

| Protocol | Best fit |
| --- | --- |
| **REST + webhooks** | Backend services sending structured requests, managing tenants/apps/agents/people/groups/files, and handling `WORK_CLOSED` asynchronously. |
| **MCP** | An AI client calling an agent's ten work tools directly and exposing your platform's MCP tools to Jarvix. |
| **A2A** | Agent-to-agent delegation where your orchestrator hands off human conversations to a Jarvix agent over JSON-RPC. |

Every piece of work opened via A2A, MCP, or REST remains visible under
`GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/work` and emits the same
[webhook events](./events-reference.md).

## Next steps

- Review [MCP](./mcp.md) for tool-level integration.
- See every HTTP, MCP, and A2A route in the [API reference](./api-reference.md).
