---
id: tenants
title: Tenants, agents, and apps
description: Model platforms, tenants, agents, and connected apps, and configure Knowledge Base sources, Sites, Team Help, and erasure.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/en/docs/tenants/
---

# Tenants, agents, and apps

Jarvix separates **who owns the business** from **who talks to people** and **which systems call the API**:

- **Platform:** a product that uses Jarvix Runtime and has customers of its own.
- **Tenant:** one customer of a platform—for example, a single gym, clinic, or city hall—identified by your
  `externalTenantId`.
- **Agent:** who talks to people for one tenant, identified by `externalAgentId`. A tenant has **one or more agents**.
  Each agent keeps its own name, tone, WhatsApp number, contact hours, capabilities, people, groups, conversations,
  work, and memory; two agents of the same tenant never see each other's people or conversations.
- **App:** a system connected to a tenant, with keys and an optional webhook of its own. An app reaches only the agents
  of its tenant that it has an explicit grant for.

Every tenant's agents share what belongs to the business as a whole: **Knowledge Base** sources, registered **Sites**,
confirmed **rules**, the **team**, connected **apps**, and the tenant's **spending limit** (`spendingLimitUsd`). Creating
a new tenant or agent requires no manual changes in your OAuth provider.

## Create and update a tenant

Only a platform registered by Jarvix manages tenants over the API (`POST /v1/tenants`, `GET /v1/tenants`,
`GET /v1/tenants/{externalTenantId}`, and `PATCH /v1/tenants/{externalTenantId}`); Console customers create their
account, agent, WhatsApp connection, and app keys at [console.agentjarvix.com](https://console.agentjarvix.com):

```bash
curl -X POST "$JARVIX_URL/v1/tenants" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalTenantId": "northside-fitness",
    "name": "Northside Fitness",
    "owners": [
      {
        "externalPersonId": "owner-dana",
        "name": "Dana Reed",
        "addresses": [{ "channel": "WHATSAPP", "address": "+12125550199" }]
      }
    ],
    "spendingLimitUsd": 250
  }'
```

Returns `201 Created` with the `Tenant` object (`externalTenantId`, `name`, `owners` with their `addresses` and
`confirmedAt`, `spendingLimitUsd`, `spendingLimitPeriod`, `spentUsd`, `spentThisMonthUsd`, and `createdAt`), or `409
Conflict` (`tenant_exists`) if that `externalTenantId` already exists on your platform. `spendingLimitPeriod` chooses
what `spendingLimitUsd` counts across all of the tenant's agents (model and machine usage in USD): `"TOTAL"` (everything
since day one, the default when omitted) or `"MONTH"` (usage since the current UTC month began, resuming automatically
with the next month). Once the applicable usage reaches `spendingLimitUsd`, no new conversations or work start (`409
spending_limit_reached`), while work already in progress finishes.

## Create, activate, and update an agent

Creating an agent over the API (`POST $JARVIX_URL/v1/tenants/{externalTenantId}/agents`) is also only for a registered
platform (an app key from `console.agentjarvix.com` updates an existing agent with `PATCH` at
`https://api.agentjarvix.com` when granted `changesAgent: true`):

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
```

Every new agent starts with `status: "SETUP"` and answers nobody until it leaves setup. Once `contactHours`, `timeZone`,
and `locale` are set, send `PATCH /v1/tenants/{externalTenantId}/agents/{externalAgentId}` with `leaveSetup: true` (to
move `status` to `"ACTIVE"`, or `409 setup_incomplete` naming any missing field) and `open: true` when it is ready to
answer people outside its team and open work:

- `GET /v1/tenants/{externalTenantId}/agents` — paginated list of the tenant's agents.
- `POST /v1/tenants/{externalTenantId}/agents/summaries` — batch-read up to 50 agents with `workInProgress`,
  `activeToday`, and `hasConversations` (platform credentials only).
- `GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}` — full agent settings and usage (`spentUsd` and
  `spentThisMonthUsd`).
- `PATCH /v1/tenants/{externalTenantId}/agents/{externalAgentId}` — partial update (`null` resets an optional field to
  its default; `personality` updates field by field; under `capabilities`, each sent key replaces that capability's
  entry).

## Agent settings

| Field | Required | Default | Description |
| --- | --- | --- | --- |
| `externalTenantId` | Yes | — | Tenant identifier (must match the URL path). |
| `externalAgentId` | Yes | — | Your stable identifier for this agent within the tenant. |
| `name` | Yes | — | Display name of the agent. |
| `status` / `leaveSetup` | `PATCH` only | `SETUP` | Starts in `SETUP`. Send `leaveSetup: true` once `contactHours`, `timeZone`, and `locale` are set to transition to `ACTIVE`; thereafter `status` toggles between `ACTIVE` and `INACTIVE`. |
| `open` | No | `false` | While `false`, the agent answers only its team and participants of open work, and joins no groups. |
| `timeZone` | Before `leaveSetup` | `null` | IANA time zone (for example `America/New_York`). |
| `locale` | Before `leaveSetup` | `null` | BCP 47 locale (for example `en-US`). |
| `contactHours` | Before `leaveSetup` | `null` | Windows when the agent may initiate contact (`weekdays` 1=Mon to 7=Sun, `start` and `end` `HH:MM`). |
| `teamHours` | No | `null` | Windows when the human team answers and the agent steps aside (finishing active conversations). |
| `personality` | No | `{}` | Optional `name`, `tone`, `personality`, `disclosesVirtualAssistant`, `otherSubjects`, `does`, and `doesNot`. |
| `answers` | No | `NAMED` | Whom the agent answers in private chats: `ANYONE`, `NAMED` (team, `agentDataPeople`, or `answeredPeople`), or `REGISTERED` (also people marked `registered: true` by an app). Participants of open work are always answered. (`answersStrangers` is a boolean alias: `true` = `ANYONE`, `false` = `NAMED`.) |
| `answeredPeople` | No | `[]` | People answered in private when `answers` is `NAMED` or `REGISTERED`, each as `{ externalPersonId }`, `{ personId }`, or `{ channel, address }`. They are answered on every channel where the agent recognizes them. Sending the list replaces the earlier one, and whoever leaves it without ever having written to the agent is erased. |
| `speaksFor` | No | `BUSINESS` | On whose behalf the agent writes to third parties when asked in chat: `BUSINESS` (hides the requester's phone and full name) or `REQUESTER`. |
| `workEnabled` | No | `true` | When `false`, open work finishes, new work requests return `409 work_disabled`, and `MESSAGE` requests still go out. |
| `memoryEnabled` | No | `true` | When `false`, the agent neither recalls nor learns per-person memories (existing memories stay intact for when it is re-enabled). |
| `personalAccountsEnabled` | No | `false` | Whether a person may link their own WhatsApp number by asking the agent in private. |
| `keptDocuments` | No | `false` | Whether a person or a group may ask the agent in conversation to keep documents (PDFs up to 200 pages, Word, Excel, JPEG/PNG photos, up to 25 MB) and web links, list or forget them, and get cited answers from them later in conversations (not inside a work in progress). An agent with its own file storage keeps links only. While `false`, the agent neither keeps anything nor lists or forgets what it kept. Setting `true` requires `knowledge-base` registered for all agents of the platform (`409 knowledge_base_not_registered`), with `knowledge-base_search`, `knowledge-base_read`, `knowledge-base_read_document`, and `knowledge-base_list_documents` declared `FREE` for `CONVERSATION` and `WORK` in `PUT /v1/actions` (together with the platform's other actions). |
| `keptDocumentsLimit` | No | `50` | Maximum documents and links (`1`–`10000`) each person or group may keep with the agent at a time. Lowering it erases nothing already kept; anyone above the new limit keeps theirs and adds nothing new. |
| `sitesByConversation` | No | `false` | Whether a person may ask the agent in conversation to use a site that they name, entering their own sign-in via a one-time link in private chat when needed (only they use it, and every send there waits for their OK). |
| `retentionDays` | No | `null` | Days to retain conversations and memory; `null` keeps them until erasure is requested. |
| `maximumActiveContacts` | No | `3` | Maximum people the agent talks to in parallel for a single piece of work. |
| `appAnswerMinutes` | No | `30` | Minutes Jarvix waits for an app to answer `QUESTION_ASKED` before asking the tenant's team. |
| `approvalEnabled` | No | `true` | When `false`, actions requiring an OK wait and are never executed without one. |
| `approvalRequirements` | No | `[]` | Actions that always require an OK on this agent, with their `approver`. |
| `groupsEnabled` | No | `false` | Enables participation in channel groups. |
| `groupSpeaksBySelf` | No | `["WORK_IN_PROGRESS"]` | When the agent speaks in groups without being mentioned (`WORK_IN_PROGRESS`, `CAN_HELP`). |
| `groupWorkDecidedBy` | No | `REQUESTER` | Who decides on work opened in a group (`REQUESTER` or `ANY_MEMBER`). |
| `memoryExcludedSubjects` | No | `[]` | Plain-language topics never stored in memory (for example `"anything clinical"`). |
| `agentDataPeople` | No | `[]` | People allowed to read agent-wide data in private chats (`x-jarvix-agent-access: true`). |
| `notFoundPlace` | No | `null` | Where the agent directs someone when the Knowledge Base has no answer: `{ kind: "TEAM" }`, `{ kind: "PHONE", number }`, or `{ kind: "LINK", url }`. |
| `spendingLimitUsd` | No | `null` | Optional USD limit (models and machines) for this agent within the tenant's `spendingLimitUsd`. |
| `spendingLimitPeriod` | No | `TOTAL` | What `spendingLimitUsd` counts: `TOTAL` (since day one, default when omitted) or `MONTH` (current UTC month, resuming next month). |
| `webDailyMessageLimit` | No | `null` | Optional 24-hour message limit per person on the Web Channel (`429 daily_limit` with `resetsAt`). |
| `capabilities` | No | `{}` | Map of capability name to `{ enabled, settings?, rule? }`. |
| `services` | No | `null` | Names of platform services this agent uses; `null` uses all services offered by the platform. |

## Connected apps and keys

A platform connects apps to a tenant under `/v1/tenants/{externalTenantId}/apps` and grants each app access to selected
agents via `PUT /v1/tenants/{externalTenantId}/apps/{appId}/grants/{externalAgentId}`:

- **Grants:** `{ receivesUnrequested, changesAgent }`. Every granted app can send requests, read its work, answer
  questions, and call MCP or A2A on that agent. `receivesUnrequested: true` also delivers work and questions started in
  chat without a request from that app; `changesAgent: true` lets the app manage people, groups, conversations, numbers,
  Web Channel accesses, and agent settings (without it, those routes return `403 agent_change_forbidden`).
- **Keys:** `POST .../apps` and `POST .../apps/{appId}/keys` return `{ key, clientId, clientSecret, app }` once (Jarvix
  never stores the raw key). Paste `key` directly as `Authorization: Bearer $JARVIX_TOKEN` in servers or tools, or
  exchange `clientId` and `clientSecret` over OAuth 2.0. Rotate keys without downtime via
  `POST .../keys/{keyId}/replace` (`daysTogether`: `1`, `7`, or `30`), or stop a key immediately via
  `POST .../keys/{keyId}/revoke`.

## What the tenant's agents know and use

- **Knowledge Base, rules, and study (`/sources`, `/rules`, `/study`):** The owner provides site URLs, uploaded files
  (PDFs up to 200 pages and 25 MB, photos, and transcribed audio up to 5 minutes), and team notes. The `knowledge-base`
  service reads the entire site ahead of time—including script-rendered pages and the PDFs, Word documents, and
  spreadsheets linked from the site—and keeps versioned passages checked on schedule. Every answer comes strictly from
  found passages and names its source; when documents do not answer or conflict, the agent says so and routes the person
  to `notFoundPlace`. Confirmed business rules (`/rules` or confirmed `/study` statements) stay in the agent's context
  on every turn without relying on search. For the agent to answer from the Knowledge Base, the platform must also
  declare the four `knowledge-base_*` read actions as `FREE` in `PUT /v1/actions` (see
  [Services](./services-overview.md)). Separately, when `keptDocuments` is `true` on an agent (requiring
  `knowledge-base` registered for all agents of the platform, or `409 knowledge_base_not_registered`), a person or group
  can ask in conversation to keep up to `keptDocumentsLimit` documents and links of their own (links only when the agent
  uses its own file storage), answering in conversations and not inside a work in progress: what a person keeps in
  private answers only them in private and never appears in `/sources`, what is kept in a group answers that group and
  its current members in private, and forgetting an item—or erasing the person, group, or agent—erases its passages too.
- **Sites (`/sites`):** Register a site once with its `address`, optional sealed `signIn` (`user`, `password`, and
  optional `authenticatorKey`, never exposed to the model or returned by the API), audience (`usedBy`: `TEAM` or
  `EVERYONE`), and open-text `guidance` (up to 4,000 characters) describing what to learn, look up, or do there. Each
  person gets an isolated browser session: the agent looks things up, asks questions or fills one-page forms, checks
  back when a reply on the site takes hours or days, and brings the answer back to the same conversation. Before
  submitting anything on a site, the agent waits for an explicit OK for that exact page, fields, and button—unless the
  owner pre-approved that form action (`allowAlways: true` on `POST .../sites/{siteId}/approvals/{approvalId}`, managed
  under `freeActions`). Even on an allowed form, if a field mixes the requester's personal details into free text rather
  than a pure lookup field, it still waits for an OK. Pages read behind a sign-in wait under `waiting-pages` until
  confirmed unless the guidance allows immediate use. Separately, when `sitesByConversation` is `true` on an agent, a
  person can also ask in conversation to use a site that they name (entering any sign-in through a one-time link sent to
  their private chat; only they use that site, and everything sent there waits for their OK).
- **Team Help (`/team`, `/team-settings`, `/team-questions`):** Register team members once on the tenant (`mayAnswer`,
  `mayApprove`, `mayTake`, and an optional `subject` such as `"pricing and payments"`). Each agent introduces itself
  during its `contactHours` and sends no customer questions to a member until they confirm (`CONFIRMED`). When the agent
  does not know something a customer asks—even with no app connected—it tells the customer it will check, strips the
  customer's name, phone, and private details from the question, asks the matching team member (`SUBJECT_THEN_ORDER` or
  `ORDER`, falling back to a confirmed tenant owner's WhatsApp if nobody on the list can answer), and brings the answer
  back to the conversation. Waiting questions can also be listed and answered via
  `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team-questions`.

## Deactivating an agent and erasing data

- **Deactivating an agent (`status: "INACTIVE"`), turning off `workEnabled`, or disabling a capability:** Nothing new
  starts, while work already in progress finishes. List open work with
  `GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/work` and finish or cancel it explicitly with
  `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/settle`.
- **Erasing a person:** `DELETE /v1/tenants/{externalTenantId}/agents/{externalAgentId}/people` erases a person from one
  agent (or `DELETE /v1/tenants/{externalTenantId}/people` across every agent of the tenant that knows that
  `externalPersonId`), canceling their open work first and emitting `PERSON_ERASED`. When someone asks an agent to erase
  their data on WhatsApp, the agent notes that the WhatsApp connection keeps its own message copy separately from the
  Runtime's per-person erasure.

## Next steps

- Send work to an agent in [Requests and work](./requests-and-work.md).
- See every tenant, app, agent, site, knowledge, and team endpoint in the [API reference](./api-reference.md).
