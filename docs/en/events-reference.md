---
id: events-reference
title: Events reference
description: Complete catalog of Jarvix Runtime webhook events, envelopes, payload fields, and Standard Webhooks headers.
kind: reference
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/en/docs/events-reference/
---

# Events reference

Every notice delivered by Jarvix Runtime—or fetched as an undelivered event from
`GET /v1/tenants/{externalTenantId}/events`—follows `OutboxEventSchema` in `@agentjarvix/sdk/contract`.

## Common envelope and headers

Delivery headers (Standard Webhooks): `webhook-id`, `webhook-timestamp`, and `webhook-signature`. See
[Webhooks](./webhooks.md) for verification with `verifyWebhook` and the 8-attempt (~28-hour) retry schedule.

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` (UUIDv7) | Unique event ID. Use it to deduplicate retries. |
| `event` | `string` | Event name from the tables below. |
| `externalTenantId` | `string` | Tenant identifier. |
| `workId` | `string \| null` | Work UUIDv7 for work events; `null` for tenant events. |
| `externalRequestId` | `string \| null` | Request ID when started by your app; `null` if started in chat or on tenant events. |
| `sequence` | `number \| null` | Increasing positive integer within a work (gaps can occur after person erasure); `null` on tenant events. |
| `createdAt` | `string` (UTC ISO) | Event creation timestamp. |
| `payload` | `object` | Event-specific payload. |

Use `ReceivedOutboxEventSchema` from `@agentjarvix/sdk/contract` to parse incoming events forward-compatibly: events
added by a newer Runtime version arrive as `event: "UNKNOWN"` with the original name in `unknownEvent` instead of
throwing.

## Work events

Work events are ordered per `workId` by `sequence`.

| Event | When it fires | Payload fields |
| --- | --- | --- |
| `WORK_STARTED` | A new piece of work opens (from a request or chat). | `work` |
| `QUESTION_ASKED` | Runtime is missing a business rule or fact and asks your app. Reply before `answerBy` or Runtime asks `team`. | `questionId`, `question`, `answerBy` |
| `APPROVAL_REQUESTED` | An approval begins waiting, or the person it waits for changes. | `forWhom`, `approval` (with `approvalId` and `waitingFor`) |
| `CONFIRMATION_REQUESTED` | Work reached a proposed outcome and `needsApplicationConfirmation` is `true`. | `outcome` (`ProposedOutcome`) |
| `DEADLINE_PASSED` | A request's `deadline` passed; work continues up to follow-up limits without committing without a new OK. | `deadline` |
| `PERSON_UNREACHABLE` | A participant could not be reached on the channel. | `person` |
| `CONTACT_REFUSED` | A participant refused contact for this work. | `person` |
| `SEND_UNCERTAIN` | An outbound send timed out and external delivery is unknown. | `messageId`, `person` (`null` for group) |
| `PARTICIPANT_CHANGED` | A participant first replies, answers a notice (`CONFIRMED`/`CANNOT`), is held for the next day (`nextAttemptAt`), is `chosen`, or gets an outcome (`CLOSED`/`WRONG_NUMBER`/`REFUSED`). | `forWhom`, `participant` |
| `WORK_CLOSED` | Work ends (`RESOLVED`, `FAILED`, or `CANCELLED`) or merges into another work. | `work` (with `outcome`), `forWhom?` |
| `WORK_REOPENED` | Closed work is reopened because the problem returned. | `reason` |
| `MESSAGE_AFTER_CLOSE` | A participant sends a reply after the work already closed. | `message` |

## Tenant events

Tenant events have `workId: null`, `externalRequestId: null`, and `sequence: null`, and never hold back work events.

| Event | When it fires | Payload fields |
| --- | --- | --- |
| `PERSON_ERASED` | A person and all of their data have been erased from the tenant. | `personId`, `externalPersonId`, `erasedAt` |
| `TALKED_WITH` | Opt-in via your application registration (not toggled by API): someone talked with a person or in a group. Never includes message text. | `talked`, `forPerson`, `groupId` |
| `CONTACT_CHECKED` | Opt-in via your application registration (not toggled by API): channel lookup confirmed an address is `REGISTERED` or `UNREGISTERED`. | `person`, `address` (E.164), `result` |
| `DO_NOT_CONTACT` | The person asked not to be written to. Runtime then only answers messages they initiate, until they say it may write again. | `person` |
| `ADDRESS_PROVEN` | Answer to `POST /people/prove-address` once the person confirms the code. Nothing moved yet—call `POST /people/identify` to assign the address (while `openWorkIds` is non-empty, the address does not move). | `person`, `address`, `currentPerson`, `openWorkIds` |
| `CONVERSATION_WITH_TEAM` | The tenant's team took over a chat (`TEAM_TYPED`) or Human Handover passed it (`HANDOVER`). | `conversationId`, `withWhom`, `cause`, `summary?` |
| `CONVERSATION_BACK` | Runtime resumed answering in a conversation returned by `APPLICATION` or `TEAM_MESSAGE`. | `conversationId`, `cause` |
| `GROUP_MEMBER_JOINED` | Opt-in via your application registration (not toggled by API): sent once for each person who enters a group by writing there (never for members added by your app), and also when a person your tenant already knows adds Runtime to a group without writing anything (in that case `sourceMessageId` matches no stored message). | `groupId`, `groupName`, `person`, `participation`, `sourceMessageId`, `firstMember`, `newPerson`, `talkedInPrivate`, `personalAccount` |

## Next steps

- Learn how to verify signatures and deduplicate deliveries in [Webhooks](./webhooks.md).
- See the endpoints that reply to `QUESTION_ASKED`, `APPROVAL_REQUESTED`, and `CONFIRMATION_REQUESTED` in the
  [API reference](./api-reference.md).
