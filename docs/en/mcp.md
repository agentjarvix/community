---
id: mcp
title: MCP
description: Connect an agent to Jarvix's per-tenant MCP server and expose your application's own MCP tools with verified caller headers.
kind: guide
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/en/docs/mcp/
---

# MCP

Jarvix supports the **Model Context Protocol (MCP)** in both directions: your agent can call Jarvix as a per-tenant MCP
server (serving MCP revisions `2026-07-28` and `2025-11-25` at the same address), and Jarvix can call your
application's MCP server (and [Jarvix Services](./services-overview.md)) to read data and take approved actions.

## Call Jarvix over MCP

Each tenant exposes a stateless Streamable HTTP MCP endpoint (`POST`) at
`https://api.agentjarvix.com/v1/tenants/{externalTenantId}/mcp`:

```json
{
  "mcpServers": {
    "jarvix": {
      "url": "https://api.agentjarvix.com/v1/tenants/northside-fitness/mcp",
      "headers": { "Authorization": "Bearer ${JARVIX_TOKEN}" }
    }
  }
}
```

For `JARVIX_TOKEN`, the simple path is to copy and use your **application key** directly in the `Authorization: Bearer`
header. Use the key only in servers and tools—never in browser or page code. A revoked key stops working in up to 10
minutes. If you prefer short-lived credentials, you can optionally exchange the key at the OAuth 2.0 token endpoint for
a Bearer JWT valid for **10 minutes** and renew it before expiry.

Work opened through MCP shares the same `OPEN`/`CLOSED` states and signed webhook notices as REST and A2A. Tenant,
people, and group management stay in the REST API.

Both MCP revisions (`2026-07-28` and `2025-11-25`) use the same address and Bearer access. Your client library chooses
the revision—there is nothing to configure in the Runtime—and both receive the same ten tools, JSON results, and error
codes. The four [Jarvix Services](./services-overview.md) also serve both revisions at the same address. Only `POST` is
accepted; any other HTTP method returns `405` with `Allow: POST`. A call can be up to 16 MiB (larger than the biggest
request the contract accepts). Files are not sent over MCP: upload them via `POST /v1/tenants/{externalTenantId}/files`
and pass only the `fileId` in your request.

### Available MCP tools

All ten tools return the same JSON payloads and refusals as the corresponding REST endpoints:

| Tool | Description |
| --- | --- |
| `send_request` | Send an `OBJECTIVE`, `CONVERSATION`, `FACT`, or `MESSAGE` (wrapped in `request`). Idempotent on `externalRequestId`. |
| `change_request` | Update an open request in flight (only changed fields; lists replace, `null` removes). |
| `cancel_request` | Cancel a request's open work and notify contacted participants. |
| `answer_question` | Answer a `QUESTION_ASKED` event (wrapped in `answer`, or `{ "unknown": true }` to ask `team`). |
| `name_approver` | Set or replace who gives a pending OK from `APPROVAL_REQUESTED`. |
| `confirm_objective` | Confirm or reject a `CONFIRMATION_REQUESTED` outcome (wrapped in `confirmation`). |
| `finish_or_cancel_work` | Settle open work (`FINISH` or `CANCEL`, optionally scoped to a `capability`). |
| `get_work` | Read one piece of work (open or closed) with participants, approvals, and outcome. |
| `list_work` | List the tenant's work in progress, optionally filtered by `capability`. |
| `list_outbox_events` | List undelivered webhook events kept for the tenant. |

### Handling MCP errors

Always check the **error code**, never the error text:

- **Tool refusals:** returned as a tool result with `isError: true`, where the text contains the same refusal JSON as
  the REST API. Inspect the `error` field (for example `"invalid_request"` or `"unknown_work"`), never the `message`
  text.
- **MCP protocol errors:** inspect the numeric JSON-RPC error code—`-32602` for an unknown tool and `-32603` for an
  internal Runtime failure. Check the code, never the text.
- **Unknown tenant (`404`):** both revisions receive HTTP `404` with `{"error":"unknown_tenant"}`. When the official
  MCP client is pinned to `2026-07-28`, it displays its own `"Version negotiation failed"` text instead—another reason
  to check the error code and never the text.

## Let Jarvix call your application's MCP tools

Your application's MCP server is not a capability—Jarvix uses its tools for your application's tenants (or a chosen
subset of tenants) so the agent can check calendars, create invoices, or query domain data.

Your MCP server URL and tenant scope are configured in your **application registration** (there is no REST API route to
register or change it). Provide the URL during onboarding or write to
[contact@agentjarvix.com](mailto:contact@agentjarvix.com) to update it.

On every MCP tool call, **Jarvix Runtime fills the caller context headers—never the model**:

| Header | Meaning |
| --- | --- |
| `x-jarvix-application` | Verified application ID. |
| `x-jarvix-tenant` | Tenant's `externalTenantId`. |
| `x-jarvix-person` | Person's `externalPersonId`, or Runtime's `personId` if the person has no `externalPersonId`. |
| `x-jarvix-runtime-person` | Runtime's own `personId` (UUIDv7), sent on every tool call that has a person—always Runtime's ID, even when `x-jarvix-person` carries your `externalPersonId`. |
| `x-jarvix-time-zone` | Person's IANA time zone, when known. |
| `x-jarvix-person-groups` | Comma-separated group IDs of the person in a private chat. |
| `x-jarvix-group` | Group ID when the call originates from a group conversation. |
| `x-jarvix-group-members` | Comma-separated member IDs in a group call. |
| `x-jarvix-run` | Current run type (`CONVERSATION`, `WORK`, `COMPOSITION`, or `CAPTURE`). |
| `x-jarvix-work` | Current `workId` (UUIDv7), when inside a work. |
| `x-jarvix-message` | Triggering message ID (UUIDv7), when woken by a person's message. |
| `x-jarvix-tenant-access` | Set to `true` only in a private chat with someone listed in `tenantDataPeople`. |

Values are percent-encoded. **Verify the caller before reading any `x-jarvix-*` header:** on every MCP tool call,
Jarvix Runtime sends an OAuth 2.0 Bearer JWT in `Authorization: Bearer <token>` (obtained via `client_credentials` with
a signed `private_key_jwt` assertion for your server's configured scope and/or audience). Check that JWT first against
the OAuth provider's JWKS (`RS256`, `ES256`, or `PS256`), verifying `iss`, `aud`, `exp`, and `client_id`, and return
`401` whenever the credential is missing or invalid. Only trust `x-jarvix-application` to name another application when
the verified JWT belongs to Jarvix Runtime; otherwise bind the call to the token's own `client_id`.

For list headers (`x-jarvix-person-groups` and `x-jarvix-group-members`), Runtime percent-encodes each ID separately
before joining them with commas, so an ID can contain an encoded comma (`%2C`). Always **split on `,` first, then
decode each item** with `decodeURIComponent` (an empty header `""` means an empty list `[]`; an absent header means no
list was sent).

In Node.js 26.15.1+, install `@agentjarvix/sdk` (`npm install @agentjarvix/sdk`) and use `createAccessVerifier` and
`readServiceCaller` from `@agentjarvix/sdk/access` to perform both checks safely (`readServiceCaller` returns
`x-jarvix-person` as `personId`; read `x-jarvix-runtime-person` directly from `request.headers` if your server also
needs Runtime's internal person ID):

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

  let applicationId: string;
  try {
    applicationId = await verify(auth.slice(7));
  } catch (error) {
    if (error instanceof AccessRefused) return new Response("Unauthorized", { status: 401 });
    if (error instanceof AccessKeysUnavailable) return new Response("Service Unavailable", { status: 503 });
    throw error;
  }

  try {
    // Only trust x-jarvix-application when the verified JWT belongs to Jarvix Runtime.
    return readServiceCaller(request.headers, {
      applicationId,
      trusted: applicationId === process.env.JARVIX_RUNTIME_CLIENT_ID,
    });
  } catch (error) {
    if (error instanceof CallerRefused) return new Response("Forbidden", { status: 403 });
    if (error instanceof CallerHeaderInvalid) return new Response("Bad Request", { status: 400 });
    throw error;
  }
}
```

## Passing files without going through the model

Receipts, PDFs, and spreadsheets travel between Jarvix Runtime and MCP servers as MCP file resources
(`@agentjarvix/sdk/mcp`; see the [`jarvix-sdk` README](https://github.com/agentjarvix/jarvix-sdk#readme) for what it
needs installed) so file bytes never pass through the language model.

## Next steps

- Delegate work from an existing agent with [A2A](./a2a.md).
- Explore ready-made multi-tenant MCP services in [Services](./services-overview.md).
