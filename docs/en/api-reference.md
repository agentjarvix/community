---
id: api-reference
title: API reference
description: Complete HTTP, Web Channel, MCP, and A2A endpoint reference for Jarvix Runtime and @agentjarvix/sdk 0.7.0.
kind: reference
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/en/docs/api-reference/
---

# API reference

Which address to use:

- **With an app's key, or from a page with the Web Channel:** `https://api.agentjarvix.com`. An app's key reaches the
  routes under `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/`. A page reaches `/web/v1/` with the access of
  one person.
- **As a platform:** the address that you receive from us. Every other `/v1/` route works only there.
- `$JARVIX_URL` in the examples is the address that applies to you.

All `/v1/*` routes authenticate with `Authorization: Bearer $JARVIX_TOKEN` and JSON request/response bodies
(`Content-Type: application/json`, up to **1 MiB** per JSON call; larger JSON bodies return `413 request_too_large`, and
files upload separately).

- **Platform credentials** (short-lived **10-minute** OAuth 2.0 Bearer JWTs) can call every `/v1/*` route for that
  platform's tenants, connected apps, and agents.
- **Connected app keys** (pasted directly as `Bearer $JARVIX_TOKEN` in servers and tools, never in browser code, or
  exchanged over OAuth 2.0; a revoked key stops working immediately) reach only
  `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/...` for agents in the app's `grants`. Every granted app can
  call `requests`, `work`, `questions`, `files`, `events`, `mcp`, and `a2a` on that agent; other agent routes require
  `changesAgent: true` on the grant (`403 agent_change_forbidden`), and tenant- or platform-wide routes return
  `403 only_platform`.
- **Web Channel routes** (`/web/v1/*`) authenticate with the 10-minute per-person `token` returned by
  `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/web/accesses`.

## Error responses

Always check the **error code**, never the error text:

- For HTTP API responses (and MCP tool refusals returned with `isError: true`), inspect the JSON `error` field (for
  example `"invalid_request"`), never the `message` strings.
- For MCP protocol errors, inspect the numeric JSON-RPC error code (`-32602` for an unknown tool, `-32603` for an
  internal Runtime failure). For an unknown agent, the MCP endpoint returns HTTP `404` with `{"error":"unknown_agent"}`
  for both `2026-07-28` and `2025-11-25` clients (the official client pinned to `2026-07-28` surfaces `"Version
  negotiation failed"` text instead—always check the status/error code).

| Status | Body shape | Meaning |
| --- | --- | --- |
| `400` | `{ "error": "invalid_request", "fields": [{ "field", "message" }] }` (or `path_mismatch`, `number_invalid`, `invalid_phone`, `order_mismatch`, `type_not_accepted`, `too_large`, `too_long`, `length_unknown`, `not_heard`) | Schema validation failed, body disagrees with URL path, or uploaded file/input violated format rules. |
| `401` | `{ "error": "unauthorized" }` | Missing, invalid, revoked, or expired Bearer credential. |
| `403` | `{ "error": "only_platform" }`, `{ "error": "agent_change_forbidden" }`, or `{ "error": "another_platform" }` | Connected app called a platform/tenant route, an ungranted agent, or an agent-management route without `changesAgent: true`, or `x-jarvix-platform` named another platform. |
| `404` | `{ "error": "unknown_agent" }` (or `unknown_tenant`, `unknown_app`, `unknown_key`, `unknown_webhook_secret`, `unknown_member`, `unknown_site`, `unknown_free_action`, `unknown_source`, `unknown_rule`, `unknown_study`, `unknown_statement`, `unknown_request`, `unknown_work`, `unknown_person`, `unknown_group`, `unknown_question`, `unknown_approval`, `unknown_capability`) | Resource does not exist (or belongs to another platform, tenant, or ungranted agent). |
| `409` | `{ "error": "tenant_exists" }` (or `agent_exists`, `app_exists`, `site_exists`, `source_exists`, `agent_in_setup`, `setup_incomplete`, `agent_inactive`, `agent_turned_off`, `work_disabled`, `spending_limit_reached`, `knowledge_base_not_registered`, `rules_full`, `reading_off`, `request_conflict`, `already_answered`, `superseded`, `no_sign_in`, `no_webhook_url`, `still_ending`, `phone_taken`, `own_number`, `number_in_use`, `number_is_contact`, `number_managed_by_operator`, `capability_installed`, `capability_in_use`, `missing_model`, `group_not_on_agent_number`, `address_already_theirs`, `address_of_agent`, `address_not_registered`) | Conflict with current resource or domain state. |
| `413` | `{ "error": "request_too_large" }` | JSON request body exceeded 1 MiB. |
| `422` | `{ "error": "address_invalid" }` (or `address_not_public`, `same_number`, `unknown_grant_agent`, `unknown_site_agent`) | Unprocessable target address or reference to an agent outside the tenant. |
| `503` | `{ "error": "access_check_unavailable" }`, `{ "error": "key_provider_unavailable" }`, `{ "error": "whatsapp_unavailable" }`, `{ "error": "knowledge_base_unavailable" }`, `{ "error": "channel_unavailable" }`, or `{ "error": "conversation_busy" }` (with `Retry-After: 30`) | Temporary upstream or active-conversation lock—retry after the delay. |

## Tenants

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/v1/platform` | Read `{ key, name }` of the platform that the call acts for. |
| `GET` | `/v1/tenants` | List tenants of the platform (`after` cursor), including each tenant's `spendingLimitUsd`, `spendingLimitPeriod`, `spentUsd`, and `spentThisMonthUsd`. |
| `POST` | `/v1/tenants` | Create a tenant (`externalTenantId`, `name`, optional `owners`, optional `spendingLimitUsd`, optional `spendingLimitPeriod`: `TOTAL` or `MONTH`; `201 Created` or `409 tenant_exists`). |
| `GET` | `/v1/tenants/{externalTenantId}` | Read tenant details, owners (with `addresses` and `confirmedAt`), `spendingLimitUsd`, `spendingLimitPeriod`, `spentUsd`, and `spentThisMonthUsd`. |
| `PATCH` | `/v1/tenants/{externalTenantId}` | Update `name`, `owners` (replaces list), `spendingLimitUsd` (`null` clears optional fields), or `spendingLimitPeriod` (`TOTAL` or `MONTH`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/people` | Erase a person (`{ "externalTenantId", "externalPersonId" }`) across every agent of the tenant that knows them. |

## Connected apps and keys

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/apps` | List apps connected to the tenant with grants, active keys (metadata only), and failing notice counts. |
| `POST` | `/v1/tenants/{externalTenantId}/apps` | Connect an app (`name`, optional `grants`) and issue its first key (`201`, returns `{ key, clientId, clientSecret, app }` once). |
| `GET` | `/v1/tenants/{externalTenantId}/apps/{appId}` | Read one connected app. |
| `PATCH` | `/v1/tenants/{externalTenantId}/apps/{appId}` | Update `name` or `webhookUrl` (`null` switches the app to fetching notices; returns `webhookSecret` once when first setting a URL). |
| `PUT` | `/v1/tenants/{externalTenantId}/apps/{appId}/grants/{externalAgentId}` | Grant or update access to an agent (`{ receivesUnrequested, changesAgent }`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/apps/{appId}/grants/{externalAgentId}` | Revoke the app's access to that agent. |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/keys` | Create an additional key for the app (`{ name }`, `201`). |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/keys/{keyId}/replace` | Create a replacement key while keeping the previous key valid for `daysTogether` (`1`, `7`, or `30`, `201`). |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/keys/{keyId}/revoke` | Revoke a key immediately (open work of the app continues). |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/webhook-secret/replace` | Rotate the app's webhook signing secret, dual-signing with both secrets for `daysTogether` (`1`, `7`, or `30`). |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/try` | Send a one-shot `APP_TRIED` notice to the app's `webhookUrl` and return `{ delivered, status }`. |
| `GET` | `/v1/tenants/{externalTenantId}/apps/{appId}/notices` | List up to 20 recent notices for the app (metadata only, never conversation text). |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/notices/retry` | Immediately retry failed notices for the app. |

## Agents and WhatsApp numbers

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/agents` | List agents of the tenant (`after` cursor). |
| `POST` | `/v1/tenants/{externalTenantId}/agents` | Create an agent in `SETUP` (`201 Created`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/summaries` | Read full configuration plus `workInProgress`, `activeToday`, and `hasConversations` for up to 50 agents of the tenant. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}` | Read full agent settings, `spendingLimitPeriod`, `spentUsd`, and `spentThisMonthUsd`. |
| `PATCH` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}` | Update agent settings, transition out of setup (`leaveSetup: true`), or toggle `status` (`ACTIVE` / `INACTIVE`) and `open`. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/capabilities` | List available capabilities and the agent's current settings for each. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/number` | Read the agent's WhatsApp number state, QR image, and pairing code (`Cache-Control: no-store`). |
| `PUT` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/number` | Connect or reconnect the agent's WhatsApp number (`{ "number": "+..." }`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/number/disconnect` | Disconnect the agent's WhatsApp number without releasing it (`DISCONNECTED`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/number` | Release the WhatsApp number, which is no longer the agent's. |
| `GET` | `/v1/numbers` | List WhatsApp numbers across the platform's tenants that had connected and are not connected now, for agents that are not turned off (`after` cursor; keep paging until `next` is `null`, `Cache-Control: no-store`). |

## Team Help

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/team` | List the tenant's team members in asking order. |
| `POST` | `/v1/tenants/{externalTenantId}/team` | Add a team member (`name`, `addresses`, `mayAnswer`, `mayApprove`, `mayTake`, optional `subject`; `201`). |
| `PUT` | `/v1/tenants/{externalTenantId}/team/order` | Reorder the tenant's team (`memberIds`, listing every member once). |
| `PATCH` | `/v1/tenants/{externalTenantId}/team/{memberId}` | Update a team member's fields (a new number in `addresses` resets them to `INVITED` for a fresh introduction). |
| `DELETE` | `/v1/tenants/{externalTenantId}/team/{memberId}` | Remove a member from the team list (`204`). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team` | Read each team member's confirmation `state` (`INVITED`, `CONFIRMED`, `WRONG_NUMBER`, `REFUSED`) with this agent. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team-settings` | Read `routing` (`SUBJECT_THEN_ORDER` or `ORDER`), `waitMinutes`, `whenNoAnswer` (`NEXT` or `SAME`), `emailOwners`, and `ownerFallback`. |
| `PATCH` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team-settings` | Update how this agent routes and waits on Team Help questions. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team-questions` | List waiting (and with `since`, answered/closed) team questions without customer identity (query: `since`, `role`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team-questions/{questionId}/answer` | Answer a waiting team question (`{ "text": "..." }`), waking the conversation to deliver the answer. |

## Knowledge Base, rules, and study

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/sources` | List the tenant's Knowledge Base sources (`SITE`, `FILE`, `NOTE`) with check timestamps, errors, and file study state. |
| `POST` | `/v1/tenants/{externalTenantId}/sources` | Add a web `SITE`, web `FILE` URL, or team `NOTE` (`language`: `PORTUGUESE`, `ENGLISH`, or `OTHER`; `201`). |
| `POST` | `/v1/tenants/{externalTenantId}/sources/files?fileName=...&language=...` | Upload a file (raw bytes in body, up to 25 MiB; PDF up to 200 pages, JPEG/PNG, or audio up to 5 minutes) to the Knowledge Base (`201`). |
| `PUT` | `/v1/tenants/{externalTenantId}/sources/{sourceId}/file?language=...` | Replace an uploaded file in the Knowledge Base (`204`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/sources/{sourceId}` | Remove a source from the Knowledge Base (`204`). |
| `GET` | `/v1/tenants/{externalTenantId}/rules` | List confirmed business rules (`STUDY` or `OWNER`) in force for the tenant. |
| `POST` | `/v1/tenants/{externalTenantId}/rules` | Add an owner business rule (`text`, optional `externalAgentIds`; `201`). |
| `PATCH` | `/v1/tenants/{externalTenantId}/rules/{ruleId}` | Update a rule's `text` or `externalAgentIds`. |
| `DELETE` | `/v1/tenants/{externalTenantId}/rules/{ruleId}` | Delete a business rule (`204`). |
| `GET` | `/v1/tenants/{externalTenantId}/study` | Read the tenant's latest Knowledge Base study (`WAITING`, `READING`, `DONE`, `PARTIAL`, `FAILED`), extracted statements, proposals, and unread reasons. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/study` | Read the tenant's study compared against a specific agent's current setup. |
| `POST` | `/v1/tenants/{externalTenantId}/study` | Start a study of all tenant sources (or retry one uploaded file with `{ "sourceId": "..." }`). |
| `PUT` | `/v1/tenants/{externalTenantId}/study/statements/{statementId}/decision` | Confirm (`YES`, with optional `correction`), reject (`NO`), or clear (`null`) a study statement. |

## Sites

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/sites` | List registered sites of the tenant, their per-agent status, sign-in check result, `waitingPages` count, and allowed `freeActions`. |
| `POST` | `/v1/tenants/{externalTenantId}/sites` | Register a site (`address`, `guidance` up to 4,000 chars, `usedBy`: `TEAM` or `EVERYONE`, optional `externalAgentIds`, optional sealed `signIn`). |
| `GET` | `/v1/tenants/{externalTenantId}/sites/{siteId}` | Read one registered site (never returns secret credentials). |
| `PATCH` | `/v1/tenants/{externalTenantId}/sites/{siteId}` | Update `address`, `guidance`, `usedBy`, `externalAgentIds`, or `signIn` (changing `address` without a new `signIn` clears the stored sign-in). |
| `DELETE` | `/v1/tenants/{externalTenantId}/sites/{siteId}` | Remove a site (`204`). Agents stop using it, and what was read there is erased. What your team corrected is kept. |
| `PUT` | `/v1/tenants/{externalTenantId}/sites/{siteId}/on` | Turn a site on or off for one agent (`{ externalAgentId, isOn }`, returning `{ canceledSends }`). |
| `PUT` | `/v1/tenants/{externalTenantId}/sites/{siteId}/sign-in` | Replace the sealed `user`, `password`, and optional `authenticatorKey` (`204`). |
| `POST` | `/v1/tenants/{externalTenantId}/sites/{siteId}/sign-in/test` | Test signing in to the site (`202 Accepted`; result appears on `signInResult`). |
| `GET` | `/v1/tenants/{externalTenantId}/sites/approvals?externalAgentId=...` | List pending site form approvals across sites used by an agent. |
| `GET` | `/v1/tenants/{externalTenantId}/sites/{siteId}/approvals` | List pending (`PENDING` or `MAYBE_SENT`) form submissions for one site. |
| `POST` | `/v1/tenants/{externalTenantId}/sites/{siteId}/approvals/{approvalId}` | Approve or reject a site form submission (`decision`: `APPROVED` or `REJECTED`, `allowAlways`, `decidedBy`). |
| `POST` | `/v1/tenants/{externalTenantId}/sites/{siteId}/approvals/{approvalId}/arrival` | Record whether a `MAYBE_SENT` submission arrived on the site (`arrived`, `decidedBy`). |
| `GET` | `/v1/tenants/{externalTenantId}/sites/{siteId}/waiting-pages` | List pages read behind a sign-in that wait for confirmation before agents answer from them. |
| `POST` | `/v1/tenants/{externalTenantId}/sites/{siteId}/waiting-pages/confirm` | Confirm `versionIds` (`{ versionIds, decidedBy }`) so agents may answer from those pages. |
| `POST` | `/v1/tenants/{externalTenantId}/sites/{siteId}/waiting-pages/refuse` | Refuse `versionIds` (`{ versionIds, decidedBy }`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/sites/{siteId}/free-actions/{actionId}` | Remove a pre-approved action from the site's allowed list (`204`). |

## Requests, work, files, and outbox events

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests` | Send an `OBJECTIVE`, `CONVERSATION`, `FACT`, or `MESSAGE` (`201` created, `200` idempotent replay). Returns `{ work: [...], next: null }`. |
| `PATCH` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests/{externalRequestId}` | Update an open request in flight. Returns `{ work: [...], next: null }`. |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests/{externalRequestId}/cancel` | Cancel an open request and notify contacted participants (requires a JSON body, even `{}`). Returns `{ work: [...], next: null }`. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/work` | List open work on the agent (query: `capability`, `after` cursor). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/{workId}` | Read one piece of work (open or closed) with participants, approvals, and outcome. |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/questions/{questionId}/answer` | Answer a `QUESTION_ASKED` event (`{ "answer" }` or `{ "unknown": true }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/{workId}/approvals/{approvalId}/approver` | Name or replace the approver for a pending approval (`204`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/{workId}/confirm` | Confirm or reject a `CONFIRMATION_REQUESTED` outcome (`{ "confirmed": true }` or `{ "confirmed": false, "reason" }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/settle` | Finish or cancel open work (`{ "decision": "FINISH" \| "CANCEL", "capability"?: "..." }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/files?fileName=...` | Upload a file to reference in a request's `files` list (raw bytes in body, MIME type in `Content-Type`; `201`, sent only in private chats). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/events` | Fetch **only undelivered** outbox events kept for up to 30 days (query: `workId`, `after` cursor). |

## People, groups, and conversations

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/people/find` | Look up a known person by channel address in the JSON body. |
| `PATCH` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/people` | Update a person's `name`, `timeZone`, and/or `registered` flag. |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/people/identify` | Link addresses (and optional `registered` or `confirmationText`) to a person, link `externalPersonId` to a `personId`, or register a 24-hour Web Channel `trial: true` person (platform only). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/people/prove-address` | Send a verification code in the person's private chat to prove ownership of an address (`text` must include `{code}`, optional `{number}` and `{agentNumber}`; emits `ADDRESS_PROVEN`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/people` | Erase everything about a person from this agent (`204`, or `503 conversation_busy` with `Retry-After: 30`; emits `PERSON_ERASED`). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups` | List groups for a person (`externalPersonId` or `personId` query) or groups the agent's number is in (`after` cursor). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups` | Create an app-defined group of known members (`201`). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}` | Read group details and members. |
| `PATCH` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}` | Rename a group. |
| `PUT` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}/participation` | Set WhatsApp group participation (`BLOCKED`, `OBSERVE`, or `PARTICIPATE`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}/quiet-notice` | Ask once for a `GROUP_QUIET` event after nobody writes in the group for `afterSeconds`. |
| `PUT` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}/members` | Add a member to a group. |
| `DELETE` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}/members` | Remove a member from a group. |
| `DELETE` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}` | Erase a group and its conversation, files, and memory (`204`, or `503 conversation_busy`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/conversations/return` | Return a conversation from the tenant's team back to Jarvix Runtime (`204`). |

## Web Channel

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/v1/web/origins` | Read allowed browser origins for the platform's Web Channel pages. |
| `PUT` | `/v1/web/origins` | Replace allowed browser origins (`{ "origins": ["https://app.example.com"] }`, up to 50). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/web/accesses` | Issue a 10-minute Web Channel `{ token, expiresAt }` for `{ person }`. |
| `GET` | `/web/v1/events` | Server-Sent Events stream (`message`, `activity`, `conversation`; resumes via `Last-Event-ID`). Uses the person's Web Channel `Bearer` token. |
| `POST` | `/web/v1/messages` | Send a Web Channel message (`TEXT`, `SELECTION`, `REACTION`, or `FILE`, plus optional one-turn `context`; returns `429 daily_limit` with `resetsAt` past `webDailyMessageLimit`). |
| `POST` | `/web/v1/files?fileName=...` | Upload a file from the Web Channel conversation. |
| `GET` | `/web/v1/files/{fileId}` | Download a file from the Web Channel conversation. |

## Platform capabilities and actions

| Method | Path | Description |
| --- | --- | --- |
| `PUT` | `/v1/capabilities/{name}` | Create (`201`) or replace (`200`) an instruction-only platform capability (`kind: "PLATFORM"`). |
| `PUT` | `/v1/capabilities/{name}/allowed` | Allow an installed core or community capability for your platform's agents (`204`, or `404 unknown_capability`). |
| `DELETE` | `/v1/capabilities/{name}/allowed` | Disallow an installed capability for your platform (`204`, `404 unknown_capability`, or `409 capability_in_use`). |
| `GET` | `/v1/capabilities` | List manifests of your platform's registered capabilities. |
| `GET` | `/v1/capabilities/{name}` | Read one registered platform capability with its manifest and instructions. |
| `PUT` | `/v1/actions` | Replace your platform's declared MCP tool actions (`approval`: `FREE` or `REQUIRED`, `runs`, optional `approver`). |

## MCP, A2A, and health

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/mcp` | Stateless Streamable HTTP MCP server exposing the ten work tools for MCP revisions `2026-07-28` and `2025-11-25` at the same address (other HTTP methods return `405 Allow: POST`; unknown agent returns `404 {"error":"unknown_agent"}`). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/a2a/.well-known/agent-card.json` | Per-agent A2A Agent Card advertising the `work` skill. |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/a2a` | Per-agent A2A JSON-RPC endpoint (`SendMessage`, `GetTask`, `ListTasks`, `CancelTask`; requires `A2A-Version: 1.0`). |
| `GET` | `/health` | Unauthenticated liveness check (`200`). |
| `GET` | `/ready` | Unauthenticated readiness check (`200` or `503`). |

## TypeScript SDK (`@agentjarvix/sdk` `0.7.0`)

The open-source TypeScript SDK ([agentjarvix/jarvix-sdk](https://github.com/agentjarvix/jarvix-sdk), Apache-2.0)
provides typed contracts, Zod schemas, the browser Web Channel client, Standard Webhooks verification, OAuth/caller
access checks, MCP file helpers, and capability definitions:

```sh
npm install @agentjarvix/sdk@0.7.0
```

Version `0.7.0` accepts everything an app sent with `0.6.0` and adds:

- **`spendingLimitPeriod` (`"TOTAL"` or `"MONTH"`) and `spentThisMonthUsd`** on tenants and agents (and on each item of
  `TenantPage`), so a spending limit can count either total model and machine usage since day one (`"TOTAL"`, the
  default when omitted) or usage in the current UTC month (`"MONTH"`, resuming automatically when the next month begins).
- **`keptDocuments` (default `false`) and `keptDocumentsLimit` (`1`–`10000`, default `50`)** on agents, allowing a
  person or a group to ask the agent in conversation to keep documents and web links, list or forget them, and get cited
  answers from them later in their own conversations (not inside a work in progress; links only when the agent uses its
  own file storage; turning `keptDocuments` on requires `knowledge-base` registered for all agents of the platform—or
  returns `409 knowledge_base_not_registered`—plus its four read actions declared `FREE` in `PUT /v1/actions`).
- **`sitesByConversation`** on agents (default `false`), allowing a person in conversation to ask the agent to use a
  site that they name—entering their own sign-in via a one-time link in private chat when needed, and waiting for their
  OK before sending anything there.
- **`addresses` on `Tenant.owners`**, plus `NamedPlatform` (`GET /v1/platform`) and `StoppedNumberPage`
  (`GET /v1/numbers`).

It requires **Node.js 26.15.1 or later** (`@agentjarvix/sdk/web-channel` also runs in browsers) and ships ES modules
only, with subpath imports (`./contract`, `./web-channel`, `./webhook`, `./access`, `./mcp`, `./capability`,
`./ownership`, `./overture`, `./region-boundary`). While the version starts with `0`, install an exact version. See the
[`jarvix-sdk` README](https://github.com/agentjarvix/jarvix-sdk#readme) for peer dependencies per subpath.

## Next steps

- Inspect all 23 webhook events in the [Events reference](./events-reference.md).
- Review end-to-end examples in [Requests and work](./requests-and-work.md) and [Webhooks](./webhooks.md).
