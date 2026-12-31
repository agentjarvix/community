---
id: tenants
title: Tenants
description: Create, read, update, and deactivate isolated customer tenants with their own contact hours, personality, groups, and capabilities.
kind: guide
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/en/docs/tenants/
---

# Tenants

A **tenant** is one customer of your application—for example, a single gym, clinic, or store. Jarvix keeps numbers,
people, groups, conversations, memory, and enabled capabilities completely separate for each tenant.

You identify each tenant with your own `externalTenantId`. Creating a new tenant requires no changes in your OAuth
identity provider: every request is automatically scoped to your application's tenants.

## Create a tenant

Send `POST https://api.agentjarvix.com/v1/tenants`:

```bash
curl -X POST https://api.agentjarvix.com/v1/tenants \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalTenantId": "northside-fitness",
    "name": "Northside Fitness",
    "timeZone": "America/New_York",
    "locale": "en-US",
    "contactHours": [
      { "weekdays": [1, 2, 3, 4, 5], "start": "08:00", "end": "20:00" },
      { "weekdays": [6], "start": "08:00", "end": "12:00" }
    ],
    "capabilities": {
      "negotiation": { "enabled": true }
    }
  }'
```

Returns `201 Created` with the full tenant object, or `409 Conflict` (`tenant_exists`) if that `externalTenantId` already
exists for your application.

## Read and update a tenant

- `GET /v1/tenants/{externalTenantId}` — returns the tenant's full configuration.
- `PATCH /v1/tenants/{externalTenantId}` — updates only the fields you send. Passing `null` removes an optional field
  (restoring its default). Under `capabilities`, each key you send **replaces that capability's entire entry**, so
  `{ "enabled": false }` also clears its `settings`. Enabling a capability that is not available to your application
  returns `400`.

## Tenant settings

| Field | Required | Default | Description |
| --- | --- | --- | --- |
| `externalTenantId` | Yes | — | Your stable identifier for the customer. |
| `name` | Yes | — | Display name of the tenant. |
| `timeZone` | Yes | — | IANA time zone (for example `America/New_York`). |
| `locale` | Yes | — | BCP 47 locale (for example `en-US`). |
| `contactHours` | Yes | — | Allowed windows to initiate contact (`weekdays` 1=Mon to 7=Sun, `start` and `end` `HH:MM`). |
| `status` | No (`PATCH` only) | `ACTIVE` | `ACTIVE` or `INACTIVE`. Accepted only in `PATCH` (sending `status` in `POST` returns `400`). |
| `personality` | No | `{}` | Optional `name`, `tone`, `personality`, `disclosesVirtualAssistant`, and `otherSubjects`. |
| `retentionDays` | No | `null` | Days to retain conversations and memory; `null` keeps them until erasure is requested. |
| `maximumActiveContacts` | No | `3` | Maximum people Jarvix talks to in parallel for a single piece of work. |
| `applicationAnswerMinutes` | No | `30` | Minutes Jarvix waits for your app to answer `QUESTION_ASKED` before asking `team`. |
| `team` | No | `[]` | Ordered list of team contacts Jarvix asks if your app does not answer a question in time. |
| `approvalEnabled` | No | `true` | When `false`, actions that require approval are never executed (they do not run without an OK). |
| `approvalRequirements` | No | `[]` | Additional actions that always require approval in this tenant, with their approver (see approver order in [Requests and work](./requests-and-work.md)). |
| `groupsEnabled` | No | `false` | Enables participation in channel groups. |
| `groupSpeaksBySelf` | No | `["WORK_IN_PROGRESS"]` | When Jarvix speaks in groups without being mentioned (`WORK_IN_PROGRESS`, `CAN_HELP`). |
| `groupWorkDecidedBy` | No | `REQUESTER` | Who decides on work opened in a group (`REQUESTER` or `ANY_MEMBER`). |
| `answersStrangers` | No | `false` | Whether Jarvix replies to people who write outside any open work. |
| `memoryExcludedSubjects` | No | `[]` | Plain-language topics Jarvix must never store in memory (for example `"medical diagnoses"`). |
| `tenantDataPeople` | No | `[]` | People allowed to read tenant-wide data in private chats (`x-jarvix-tenant-access: true`). |
| `capabilities` | No | `{}` | Map of capability name to `{ enabled, settings? }`. |

## Deactivating a tenant or disabling a capability

- **Deactivating a tenant (`status: "INACTIVE"`):** Nothing new starts. Work already in progress finishes, and the
  tenant's people are still answered about it.
- **Disabling a capability:** Nothing new starts with that capability, while work already in progress finishes with it.

In both cases, you can list open work with `GET /v1/tenants/{externalTenantId}/work` and tell Jarvix explicitly to
finish or cancel it with `POST /v1/tenants/{externalTenantId}/work/settle` (`{ "decision": "FINISH" }` or
`{ "decision": "CANCEL" }`, optionally scoped by `capability`).

## Erasing a person or a tenant

- **Erasing a person:** Cancels the person's open work first (letting contacted participants know it is no longer
  needed), then removes the person's records and memory in that tenant. A person can ask the agent directly in private
  chat to forget them, or an operator can run the Runtime's person-erasure command.
- **Erasing a tenant:** The Runtime's tenant-erasure command shows matching IDs and counts before any deletion is
  confirmed. Once confirmed, it closes the tenant to new messages, waits for active work to finish, releases its
  WhatsApp number, erases its memory, removes its database records, and queues stored files for removal—safely
  resuming from where it stopped if interrupted.
- **WhatsApp copy of messages:** When a person asks an agent to erase their data (or is erased in the Runtime), the
  agent warns that the WhatsApp connection keeps a copy of messages separately from the Runtime's per-person erasure
  (currently with no automatic expiration deadline; releasing or erasing the whole number removes the account's data
  from the connection).

## Next steps

- Send work to a tenant in [Requests and work](./requests-and-work.md).
- See all endpoints in the [API reference](./api-reference.md).
