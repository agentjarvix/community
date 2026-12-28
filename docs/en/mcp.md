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

Values are percent-encoded. **Verify the caller before reading any `x-jarvix-*` header:** on every MCP tool call,
Jarvix Runtime sends an OAuth 2.0 Bearer JWT in `Authorization: Bearer <token>` (obtained via `client_credentials` with
a signed `private_key_jwt` assertion for your server's configured scope and/or audience). Check that JWT first against
the OAuth provider's JWKS (`RS256`, `ES256`, or `PS256`), verifying `iss`, `aud`, `exp`, and `client_id`, and return
`401` whenever the credential is missing or invalid. Only trust `x-jarvix-application` to name another application when
the verified JWT belongs to Jarvix Runtime; otherwise bind the call to the token's own `client_id`.

For list headers (`x-jarvix-person-groups` and `x-jarvix-group-members`), Runtime percent-encodes each ID separately
before joining them with commas, so an ID can contain an encoded comma (`%2C`). Always **split on `,` first, then
decode each item** with `decodeURIComponent` (an empty header `""` means an empty list `[]`; an absent header means no
list was sent):

```ts
import { createRemoteJWKSet, jwtVerify } from "jose";

const jwks = createRemoteJWKSet(new URL(process.env.OAUTH_JWKS_URI!));

function decodeHeader(headers: Headers, name: string): string | undefined {
  const raw = headers.get(name);
  return raw === null ? undefined : decodeURIComponent(raw);
}

function decodeIdList(headers: Headers, name: string): string[] | undefined {
  const raw = headers.get(name);
  if (raw === null) return undefined;
  // Split on "," BEFORE decoding: Runtime encodes each ID individually, so an ID may contain "%2C".
  return raw === "" ? [] : raw.split(",").map((item) => decodeURIComponent(item.trim()));
}

async function authenticateMcpCall(request: Request) {
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return new Response("Unauthorized", { status: 401 });

  let clientId: unknown;
  try {
    const { payload } = await jwtVerify(auth.slice(7), jwks, {
      issuer: process.env.OAUTH_ISSUER!,
      audience: process.env.MCP_AUDIENCE!,
      algorithms: ["RS256", "ES256", "PS256"],
      requiredClaims: ["exp"],
    });
    clientId = payload.client_id;
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }

  if (typeof clientId !== "string" || !clientId) {
    return new Response("Unauthorized", { status: 401 });
  }

  // Only trust x-jarvix-application when the verified JWT belongs to Jarvix Runtime.
  const trustedRuntime = clientId === process.env.JARVIX_RUNTIME_CLIENT_ID;
  try {
    const namedApp = decodeHeader(request.headers, "x-jarvix-application");
    if (trustedRuntime && !namedApp) return new Response("Bad Request", { status: 400 });
    if (!trustedRuntime && namedApp && namedApp !== clientId) {
      return new Response("Forbidden", { status: 403 });
    }
    const tenant = decodeHeader(request.headers, "x-jarvix-tenant");
    if (!tenant) return new Response("Bad Request", { status: 400 });

    return {
      application: namedApp ?? clientId,
      tenant,
      person: decodeHeader(request.headers, "x-jarvix-person"),
      personGroups: decodeIdList(request.headers, "x-jarvix-person-groups"),
      group: decodeHeader(request.headers, "x-jarvix-group"),
      groupMembers: decodeIdList(request.headers, "x-jarvix-group-members"),
      tenantAccess: request.headers.get("x-jarvix-tenant-access") === "true",
    };
  } catch {
    return new Response("Bad Request", { status: 400 });
  }
}
```

## Passing files without going through the model

Receipts, PDFs, and spreadsheets travel between Jarvix Runtime and MCP servers as MCP file resources so file bytes
never pass through the language model.

## Next steps

- Delegate work from an existing agent with [A2A](./a2a.md).
- Explore ready-made multi-tenant MCP services in [Services](./services-overview.md).
