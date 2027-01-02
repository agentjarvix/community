---
id: mcp
title: MCP
description: Connect an AI client to Jarvix's per-agent MCP server and expose your platform's own MCP tools with verified caller headers.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/en/docs/mcp/
---

# MCP

Jarvix supports the **Model Context Protocol (MCP)** in both directions: your AI client can call any agent in Jarvix as
a per-agent MCP server (serving MCP revisions `2026-07-28` and `2025-11-25` at the same address), and Jarvix can call
your platform's MCP servers (and [Jarvix Services](./services-overview.md)) to read data and take approved actions.

## Call an agent over MCP

Each agent exposes a stateless Streamable HTTP MCP endpoint (`POST`) at
`$JARVIX_URL/v1/tenants/{externalTenantId}/agents/{externalAgentId}/mcp` (`https://api.agentjarvix.com` with a connected
app's key, or your platform address as a platform):

```json
{
  "mcpServers": {
    "jarvix": {
      "url": "${JARVIX_URL}/v1/tenants/northside-fitness/agents/front-desk/mcp",
      "headers": { "Authorization": "Bearer ${JARVIX_TOKEN}" }
    }
  }
}
```

For `JARVIX_TOKEN`, you can paste a connected app's **key** directly in the `Authorization: Bearer` header (provided
that app has a grant for `{externalAgentId}`), or use a short-lived **10-minute** OAuth 2.0 Bearer JWT. Keep keys only
in servers and developer tools—never in browser or page code. A revoked app key stops working immediately.

Work opened through MCP shares the same `OPEN`/`CLOSED` states and signed webhook notices as REST and A2A. Because the
URL already identifies `{externalTenantId}` and `{externalAgentId}`, the listed MCP tool schemas omit those two path
fields automatically. Tenant, app, agent, people, and group management stay in the REST API.

Both MCP revisions (`2026-07-28` and `2025-11-25`) use the same address and Bearer access. Your client library chooses
the revision—there is nothing to configure in the Runtime—and both receive the same ten tools, JSON results, and error
codes. The [Jarvix Services](./services-overview.md) also serve both revisions at the same address. Only `POST` is
accepted; any other HTTP method returns `405` with `Allow: POST`. Files are not sent over MCP: upload them via
`POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/files` and pass only the `fileId` in your request.

### Available MCP tools

All ten tools return the same JSON payloads and refusals as the corresponding REST endpoints:

| Tool | Description |
| --- | --- |
| `send_request` | Send an `OBJECTIVE`, `CONVERSATION`, `FACT`, or `MESSAGE` (wrapped in `request`). Idempotent on `externalRequestId`. |
| `change_request` | Update an open request in flight (only changed fields; lists replace, `null` removes). |
| `cancel_request` | Cancel a request's open work and notify contacted participants. |
| `answer_question` | Answer a `QUESTION_ASKED` event (wrapped in `answer`, or `{ "unknown": true }` to ask the tenant's team). |
| `name_approver` | Set or replace who gives a pending OK from `APPROVAL_REQUESTED`. |
| `confirm_objective` | Confirm or reject a `CONFIRMATION_REQUESTED` outcome (wrapped in `confirmation`). |
| `finish_or_cancel_work` | Settle open work (`FINISH` or `CANCEL`, optionally scoped to a `capability`). |
| `get_work` | Read one piece of work (open or closed) with participants, approvals, and outcome. |
| `list_work` | List the agent's work in progress, optionally filtered by `capability`. |
| `list_outbox_events` | List undelivered webhook events kept for the agent. |

### Handling MCP errors

Always check the **error code**, never the error text:

- **Tool refusals:** returned as a tool result with `isError: true`, where the text contains the same refusal JSON as
  the REST API. Inspect the `error` field (for example `"invalid_request"` or `"unknown_work"`), never the `message`
  text.
- **MCP protocol errors:** inspect the numeric JSON-RPC error code—`-32602` for an unknown tool and `-32603` for an
  internal Runtime failure. Check the code, never the text.
- **Unknown agent (`404`):** both revisions receive HTTP `404` with `{"error":"unknown_agent"}` when the tenant or agent
  does not exist (or `403` `{"error":"only_platform"}` when a connected app lacks a grant for that agent). When the
  official MCP client is pinned to `2026-07-28`, it displays its own `"Version negotiation failed"` text instead—another
  reason to check the status/error code and never the text.

## Let Jarvix call your platform's MCP tools

Your platform's MCP server is not a capability—Runtime's agents use its tools for your platform's tenants (for every
agent, selected agents, or agents that enable it under `services`) so an agent can check calendars, create invoices, or
query live domain data. Your platform declares which MCP tool actions are free or require an OK via `PUT /v1/actions`
each time it starts (any undeclared action requires an OK).

Your MCP server URL and scope are configured in your **platform registration** (there is no REST API route to register
or change it). Provide the URL during onboarding or write to [contact@agentjarvix.com](mailto:contact@agentjarvix.com)
to update it. If a server is registered as **public** (requiring no key, such as a public documentation server), Runtime
sends only the tool request—no `Authorization` header and no `x-jarvix-*` headers—and continues conversations without
its tools if it does not answer.

On every call to a non-public MCP server, **Jarvix Runtime fills the caller context headers—never the model**:

| Header | Meaning |
| --- | --- |
| `x-jarvix-platform` | Verified platform name. |
| `x-jarvix-tenant` | Tenant's `externalTenantId`. |
| `x-jarvix-agent` | Agent's `externalAgentId` (required on agent runs via `readServiceCaller`; optional on platform-only service endpoints via `readPlatformCaller`). |
| `x-jarvix-person` | Person's `externalPersonId`, or Runtime's `personId` if the person has no `externalPersonId`. |
| `x-jarvix-runtime-person` | Runtime's own `personId` (UUIDv7), sent on every tool call that has a person—always Runtime's ID, even when `x-jarvix-person` carries your `externalPersonId`. |
| `x-jarvix-time-zone` | Person's IANA time zone (or the agent's when the person's is unknown). |
| `x-jarvix-person-groups` | Comma-separated group IDs of the person in a private chat (up to 256 IDs). |
| `x-jarvix-runtime-person-groups` | Comma-separated Runtime group IDs (UUIDv7) of the person in a private `CONVERSATION` run (up to 256 IDs). |
| `x-jarvix-group` | Group ID when the call originates from a group conversation. |
| `x-jarvix-runtime-group` | Runtime's own group ID (UUIDv7) when a `CONVERSATION` call originates from a group chat. |
| `x-jarvix-group-members` | Comma-separated member IDs in a group call (up to 256 IDs). |
| `x-jarvix-run` | Current run type (`CONVERSATION`, `WORK`, `COMPOSITION`, or `CAPTURE`). |
| `x-jarvix-work` | Current `workId` (UUIDv7), when inside a work. |
| `x-jarvix-message` | Triggering message ID (UUIDv7), when woken by a person's message. |
| `x-jarvix-context-id` | The `id` of the Web Channel page context sent with the message being answered. Verify that the person may see what it names. |
| `x-jarvix-agent-access` | Set to `true` only in a private chat with someone listed in the agent's `agentDataPeople`. |

Values are percent-encoded. **Verify the caller before reading any `x-jarvix-*` header:** on every authenticated MCP
tool call, Jarvix Runtime sends an OAuth 2.0 Bearer JWT in `Authorization: Bearer <token>`. Check that JWT first
against the OAuth provider's JWKS (`RS256`, `ES256`, or `PS256`), verifying `iss`, `aud`, `exp`, and `client_id`, and
return `401` whenever the credential is missing or invalid. Only trust `x-jarvix-platform` to name another platform when
the verified JWT belongs to Jarvix Runtime; otherwise bind the call to the token's own `platformId`.

For list headers (`x-jarvix-person-groups`, `x-jarvix-runtime-person-groups`, and `x-jarvix-group-members`), Runtime
percent-encodes each ID separately before joining them with commas, so an ID can contain an encoded comma (`%2C`). Always
**split on `,` first, then decode each item** with `decodeURIComponent` (an empty header `""` means an empty list `[]`;
an absent header means no list was sent).

In Node.js 26.15.1+, install `@agentjarvix/sdk` (`npm install @agentjarvix/sdk@0.7.0`) and use `createAccessVerifier`
and `readServiceCaller` from `@agentjarvix/sdk/access` (`readPlatformCaller` on endpoints that only platform code calls
for a tenant as a whole):

```ts
import {
  AccessKeysUnavailable,
  AccessRefused,
  CallerHeaderInvalid,
  CallerRefused,
  createAccessVerifier,
  readServiceCaller,
  type ServiceCaller,
} from "@agentjarvix/sdk/access";

const verify = createAccessVerifier({
  issuer: process.env.OAUTH_ISSUER!,
  audience: process.env.MCP_AUDIENCE!,
  jwksUri: process.env.OAUTH_JWKS_URI!,
});

async function authenticateMcpCall(request: Request): Promise<ServiceCaller | Response> {
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return new Response("Unauthorized", { status: 401 });

  let platformId: string;
  try {
    platformId = await verify(auth.slice(7));
  } catch (error) {
    if (error instanceof AccessRefused) return new Response("Unauthorized", { status: 401 });
    if (error instanceof AccessKeysUnavailable) return new Response("Service Unavailable", { status: 503 });
    throw error;
  }

  try {
    // Only trust x-jarvix-platform for another platform when the verified JWT belongs to Jarvix Runtime.
    return readServiceCaller(request.headers, {
      platformId,
      trusted: platformId === process.env.JARVIX_RUNTIME_CLIENT_ID,
    });
  } catch (error) {
    if (error instanceof CallerRefused) return new Response("Forbidden", { status: 403 });
    if (error instanceof CallerHeaderInvalid) return new Response("Bad Request", { status: 400 });
    throw error;
  }
}
```

On the Web Channel, an MCP tool of yours can also return a `ProposedAction` (`ProposedActionSchema` in
`@agentjarvix/sdk/contract`) under `action` in its structured content—describing one of your app's own routes
(`POST`/`PUT`/`PATCH`/`DELETE`), optional `body`, and `changes` (`{ label, before, after }`)—so the page renders a
confirmation button that executes with the person's own browser session without the model writing any of it.

## Passing files without going through the model

Receipts, PDFs, and spreadsheets travel between Jarvix Runtime and MCP servers as MCP file resources
(`@agentjarvix/sdk/mcp`; see the [`jarvix-sdk` README](https://github.com/agentjarvix/jarvix-sdk#readme) for peer
dependencies) so file bytes never pass through the language model.

## Next steps

- Delegate work from an existing agent with [A2A](./a2a.md).
- Explore ready-made multi-tenant MCP services in [Services](./services-overview.md).
