---
id: api-reference
title: API reference
description: Complete HTTP, MCP, and A2A endpoint reference for Jarvix Runtime, authentication, errors, and @agentjarvix/sdk exports.
kind: reference
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/en/docs/api-reference/
---

# API reference

Base URL for the hosted service: `https://api.agentjarvix.com`.

All `/v1/*` routes authenticate with `Authorization: Bearer $JARVIX_TOKEN` and JSON request/response bodies
(`Content-Type: application/json`). The simple path is to use your **application key** directly in servers and tools
(never in browser or page code; a revoked key stops working in up to 10 minutes). If you prefer short-lived
credentials, exchange your key at the OAuth 2.0 token endpoint for a Bearer JWT valid for **10 minutes** and renew it
before expiry. Path parameters (such as `externalTenantId` or `externalRequestId`) are scoped to the authenticated
application.

## Error responses

Always check the **error code**, never the error text:

- For HTTP API responses (and MCP tool refusals returned with `isError: true`), inspect the JSON `error` field (for
  example `"invalid_request"`), never the `message` strings.
- For MCP protocol errors, inspect the numeric JSON-RPC error code (`-32602` for an unknown tool, `-32603` for an
  internal Runtime failure); check the code, never the text. For an unknown tenant, the MCP endpoint returns HTTP `404`
  with `{"error":"unknown_tenant"}` for both `2026-07-28` and `2025-11-25` clients (note that the official client pinned
  to `2026-07-28` surfaces `"Version negotiation failed"` text instead—still check the code).

| Status | Body shape | Meaning |
| --- | --- | --- |
| `400` | `{ "error": "invalid_request", "fields": [{ "field", "message" }] }` | Schema validation failed, body disagrees with path, or domain precondition failed (such as an unknown person without `addresses` or a disabled capability in `capabilitySettings`). |
| `401` | `{ "error": "unauthorized" }` | Missing, invalid, or expired Bearer credential. |
| `404` | `{ "error": "unknown_tenant" }` (or `unknown_request`, `unknown_work`, `unknown_person`, `unknown_group`, `unknown_question`, `unknown_approval`, `unknown_capability`) | Resource does not exist for this application. |
| `409` | `{ "error": "tenant_exists" }` (or `request_conflict` with `fields`, `capability_installed`, `capability_in_use`, `missing_model`, `group_not_on_tenant_number`, `address_already_theirs`, `address_of_tenant`, `address_not_registered`) | Conflict with current resource or domain state. |
| `503` | `{ "error": "access_check_unavailable" }`, `{ "error": "channel_unavailable" }`, or `{ "error": "conversation_busy" }` (with `Retry-After: 30`) | Temporary authorization check outage, unavailable channel, or active conversation blocking erasure—retry after the delay. |

## Tenants

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/v1/tenants` | Create a tenant (`201 Created`, or `409 tenant_exists`). `status` is not accepted in `POST` (`400`). |
| `GET` | `/v1/tenants/{externalTenantId}` | Read full tenant configuration. |
| `PATCH` | `/v1/tenants/{externalTenantId}` | Update tenant settings (`null` resets optional fields; `status` is accepted here). Each key under `capabilities` replaces that capability's entire entry. |

## Requests and work

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/requests` | Send an `OBJECTIVE`, `CONVERSATION`, `FACT`, or `MESSAGE` (`201` created, `200` idempotent replay). Supports `people`, `groups` (`{ groupId, text }`), and `files` (`{ fileId, caption? }`). Returns `{ work: [...], next: null }` (`work: []` for `FACT` and `MESSAGE`). |
| `PATCH` | `/v1/tenants/{externalTenantId}/requests/{externalRequestId}` | Update an open request (`goal`, `people`, `groups`, `files`, `approver`, `deadline`, `capabilitySettings`, `resultSchema`, etc.). Returns `{ work: [...], next: null }`. |
| `POST` | `/v1/tenants/{externalTenantId}/requests/{externalRequestId}/cancel` | Cancel an open request and notify contacted participants. Requires a JSON body (even `{}`; `reason` is optional; no body returns `400`). Returns `{ work: [...], next: null }`. |
| `GET` | `/v1/tenants/{externalTenantId}/work` | List open work (query: `capability`, `after` cursor). |
| `GET` | `/v1/tenants/{externalTenantId}/work/{workId}` | Read one piece of work with participants, approvals, and outcome. |
| `POST` | `/v1/tenants/{externalTenantId}/questions/{questionId}/answer` | Answer a `QUESTION_ASKED` event (`{ "answer" }` or `{ "unknown": true }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/work/{workId}/approvals/{approvalId}/approver` | Name or replace the approver for a pending approval (`204`). |
| `POST` | `/v1/tenants/{externalTenantId}/work/{workId}/confirm` | Confirm or reject a `CONFIRMATION_REQUESTED` outcome (`{ "confirmed": true }` or `{ "confirmed": false, "reason" }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/work/settle` | Finish or cancel open work (`{ "decision": "FINISH" | "CANCEL", "capability"?: "..." }`, `204`). |

## Files

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/files?fileName=...` | Upload a file to reference in a request's `files` list. Send raw bytes in the body with its MIME type in `Content-Type`; returns `201` with `{ fileId, contentType, byteSize, fileName? }`. Sent only in private chats, never in groups. |

## Outbox events

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/events` | Fetch **only undelivered** events kept for up to 30 days (query: `workId`, `after` cursor). |

## People

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/people/find` | Look up a known person by channel address in the body (keeps phone numbers out of URL logs). |
| `PATCH` | `/v1/tenants/{externalTenantId}/people` | Update a person's `name` and/or `timeZone`. |
| `POST` | `/v1/tenants/{externalTenantId}/people/identify` | Link addresses to a person or attach your `externalPersonId` to a Runtime `personId`. Optional `confirmationText` is sent once to each address after linking; if the channel cannot send it, returns `503 channel_unavailable`, and the addresses are already linked. |
| `POST` | `/v1/tenants/{externalTenantId}/people/prove-address` | Ask a person to prove that an address is theirs: they get a code in their existing private conversation and send it back from that address (`text` must include `{code}`; optional `{number}` for the address to prove and `{tenantNumber}` for where the code is sent; returns `204`, `409`, or `503 channel_unavailable`; emits `ADDRESS_PROVEN` when confirmed). |
| `DELETE` | `/v1/tenants/{externalTenantId}/people` | Erase everything about a person in the tenant (`204`, or `503 conversation_busy` with `Retry-After: 30`; emits `PERSON_ERASED`). |

## Groups

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/groups` | With `externalPersonId` or `personId` in the query, lists groups for that person; without a person parameter, lists the groups the tenant's number is in (optional `after` cursor). |
| `POST` | `/v1/tenants/{externalTenantId}/groups` | Create an application-defined group of known members (`201`). |
| `GET` | `/v1/tenants/{externalTenantId}/groups/{groupId}` | Read group details and members. |
| `PATCH` | `/v1/tenants/{externalTenantId}/groups/{groupId}` | Rename a group. |
| `PUT` | `/v1/tenants/{externalTenantId}/groups/{groupId}/participation` | Change how Runtime participates in a WhatsApp group on the tenant's number. |
| `PUT` | `/v1/tenants/{externalTenantId}/groups/{groupId}/members` | Add a member to a group. |
| `DELETE` | `/v1/tenants/{externalTenantId}/groups/{groupId}/members` | Remove a member from a group. |
| `DELETE` | `/v1/tenants/{externalTenantId}/groups/{groupId}` | Erase a group and its conversation, files, and memory (`204`, or `503 conversation_busy` with `Retry-After: 30`). |

## Conversations

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/conversations/return` | Return a conversation from the tenant's team back to Jarvix Runtime (`204`). |

## Application capabilities

| Method | Path | Description |
| --- | --- | --- |
| `PUT` | `/v1/capabilities/{name}` | Create (`201`) or replace (`200`) an instruction-only application capability. |
| `PUT` | `/v1/capabilities/{name}/allowed` | Allow an installed core or community capability for your application's tenants (`204`, or `404 unknown_capability`). |
| `DELETE` | `/v1/capabilities/{name}/allowed` | Disallow an installed capability for your application's tenants (`204`, `404 unknown_capability`, or `409 capability_in_use` with a `message` naming tenants that still have the capability, on or off). |
| `GET` | `/v1/capabilities` | List manifests of your application's registered capabilities. |
| `GET` | `/v1/capabilities/{name}` | Read one registered capability with its manifest and instructions. |

## Application actions

| Method | Path | Description |
| --- | --- | --- |
| `PUT` | `/v1/actions` | Call each time your application starts to replace its declared MCP tool actions (which ones require approval and in which run kinds each may be used). |

## MCP, A2A, and health

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/mcp` | Stateless Streamable HTTP MCP server exposing the ten work tools for MCP revisions `2026-07-28` and `2025-11-25` at the same address (client chooses revision; up to 16 MiB per call; files go through `POST /files` and pass `fileId`; other methods return `405 Allow: POST`; unknown tenant returns `404` `{"error":"unknown_tenant"}`). |
| `GET` | `/v1/tenants/{externalTenantId}/a2a/.well-known/agent-card.json` | A2A Agent Card advertising the `work` skill (`application/json` input; `application/json` and `text/plain` output). |
| `POST` | `/v1/tenants/{externalTenantId}/a2a` | A2A JSON-RPC endpoint (`SendMessage`, `GetTask`, `ListTasks`, `CancelTask`; requires `A2A-Version: 1.0` header; no streaming or push notifications). |
| `GET` | `/health` | Unauthenticated liveness check (`200`). |

## TypeScript SDK (`@agentjarvix/sdk`)

The open-source TypeScript SDK ([agentjarvix/jarvix-sdk](https://github.com/agentjarvix/jarvix-sdk), Apache-2.0)
provides typed contracts, Zod schemas, Standard Webhooks verification, OAuth/caller access checks, MCP helpers, and
capability definitions:

```sh
npm install @agentjarvix/sdk
```

It requires **Node.js 26.15.1 or later** and ships ES modules only, with separate subpath imports (no root import).
While the version starts with `0`, install an exact version. See the
[`jarvix-sdk` README](https://github.com/agentjarvix/jarvix-sdk#readme) for the full list of subpaths and what each
one needs installed.

## Next steps

- Inspect all 20 webhook events in the [Events reference](./events-reference.md).
- Review end-to-end examples in [Requests and work](./requests-and-work.md) and [Webhooks](./webhooks.md).
