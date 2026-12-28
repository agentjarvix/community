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

| Status | Body shape | Meaning |
| --- | --- | --- |
| `400` | `{ "error": "invalid_request", "fields": [{ "field", "message" }] }` | Schema validation failed, body disagrees with path, or domain precondition failed (such as an unknown person without `addresses` or a disabled capability in `capabilitySettings`). |
| `401` | `{ "error": "unauthorized" }` | Missing, invalid, or expired Bearer JWT. |
| `404` | `{ "error": "unknown_tenant" }` (or `unknown_request`, `unknown_work`, `unknown_person`, `unknown_group`, `unknown_question`, `unknown_approval`, `unknown_capability`) | Resource does not exist for this application. |
| `409` | `{ "error": "tenant_exists" }` (or `request_conflict` with `fields`, `capability_installed`, `missing_model`, `group_not_on_tenant_number`) | Conflict with current resource or domain state. |
| `503` | `{ "error": "access_check_unavailable" }` or `{ "error": "conversation_busy" }` (with `Retry-After: 30`) | Temporary authorization check outage or active conversation blocking erasure—retry after the delay. |

## Tenants

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/v1/tenants` | Create a tenant (`201 Created`, or `409 tenant_exists`). `status` is not accepted in `POST` (`400`). |
| `GET` | `/v1/tenants/{externalTenantId}` | Read full tenant configuration. |
| `PATCH` | `/v1/tenants/{externalTenantId}` | Update tenant settings (`null` resets optional fields; `status` is accepted here). Each key under `capabilities` replaces that capability's entire entry. |

## Requests and work

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/requests` | Send an `OBJECTIVE`, `CONVERSATION`, or `FACT` (`201` created, `200` idempotent replay). Returns `{ work: [...], next: null }` (`work: []` for `FACT`). |
| `PATCH` | `/v1/tenants/{externalTenantId}/requests/{externalRequestId}` | Update an open request (`goal`, `people`, `approver`, `deadline`, `capabilitySettings`, `resultSchema`, etc.). Returns `{ work: [...], next: null }`. |
| `POST` | `/v1/tenants/{externalTenantId}/requests/{externalRequestId}/cancel` | Cancel an open request and notify contacted participants. Requires a JSON body (even `{}`; `reason` is optional; no body returns `400`). Returns `{ work: [...], next: null }`. |
| `GET` | `/v1/tenants/{externalTenantId}/work` | List open work (query: `capability`, `after` cursor). |
| `GET` | `/v1/tenants/{externalTenantId}/work/{workId}` | Read one piece of work with participants, approvals, and outcome. |
| `POST` | `/v1/tenants/{externalTenantId}/questions/{questionId}/answer` | Answer a `QUESTION_ASKED` event (`{ "answer" }` or `{ "unknown": true }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/work/{workId}/approvals/{approvalId}/approver` | Name or replace the approver for a pending approval (`204`). |
| `POST` | `/v1/tenants/{externalTenantId}/work/{workId}/confirm` | Confirm or reject a `CONFIRMATION_REQUESTED` outcome (`{ "confirmed": true }` or `{ "confirmed": false, "reason" }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/work/settle` | Finish or cancel open work (`{ "decision": "FINISH" | "CANCEL", "capability"?: "..." }`, `204`). |

## Outbox events

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/events` | Fetch **only undelivered** events kept for up to 30 days (query: `workId`, `after` cursor). |

## People

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/people/find` | Look up a known person by channel address in the body (keeps phone numbers out of URL logs). |
| `PATCH` | `/v1/tenants/{externalTenantId}/people` | Update a person's `name` and/or `timeZone`. |
| `POST` | `/v1/tenants/{externalTenantId}/people/identify` | Link addresses to a person or attach your `externalPersonId` to a Runtime `personId`. |
| `DELETE` | `/v1/tenants/{externalTenantId}/people` | Erase everything about a person in the tenant (`204`, or `503 conversation_busy` with `Retry-After: 30`; emits `PERSON_ERASED`). |

## Groups

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/groups` | List groups for a person (requires `externalPersonId` or `personId` in the query string, otherwise `400`; optional `after` cursor). |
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
| `GET` | `/v1/capabilities` | List manifests of your application's registered capabilities. |
| `GET` | `/v1/capabilities/{name}` | Read one registered capability with its manifest and instructions. |

## MCP, A2A, and health

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/mcp` | Stateless Streamable HTTP MCP server for the tenant (other methods return `405 Allow: POST`). |
| `GET` | `/v1/tenants/{externalTenantId}/a2a/.well-known/agent-card.json` | A2A Agent Card for the tenant. |
| `POST` | `/v1/tenants/{externalTenantId}/a2a` | A2A JSON-RPC task endpoint for the tenant. |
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

- Inspect all 17 webhook events in the [Events reference](./events-reference.md).
- Review end-to-end examples in [Requests and work](./requests-and-work.md) and [Webhooks](./webhooks.md).
