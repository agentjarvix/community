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
server, and Jarvix can call your application's MCP server (and [Jarvix Services](./services-overview.md)) to read data
and take approved actions.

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
| `x-jarvix-person` | Person's `externalPersonId` (or Runtime's `personId` if none was set). |
| `x-jarvix-time-zone` | Person's IANA time zone, when known. |
| `x-jarvix-person-groups` | Comma-separated group IDs of the person in a private chat. |
| `x-jarvix-group` | Group ID when the call originates from a group conversation. |
| `x-jarvix-group-members` | Comma-separated member IDs in a group call. |
| `x-jarvix-run` | Current run type (`CONVERSATION`, `WORK`, `COMPOSITION`, or `CAPTURE`). |
| `x-jarvix-work` | Current `workId` (UUIDv7), when inside a work. |
| `x-jarvix-message` | Triggering message ID (UUIDv7), when woken by a person's message. |
| `x-jarvix-tenant-access` | Set to `true` only in a private chat with someone listed in `tenantDataPeople`. |

Values are percent-encoded. Decode each header value with `decodeURIComponent` in your MCP server (and split
comma-separated lists such as `x-jarvix-person-groups` and `x-jarvix-group-members` after reading them).

## Passing files without going through the model

Receipts, PDFs, and spreadsheets travel between Jarvix Runtime and MCP servers as MCP file resources so file bytes
never pass through the language model.

## Next steps

- Delegate work from an existing agent with [A2A](./a2a.md).
- Explore ready-made multi-tenant MCP services in [Services](./services-overview.md).
