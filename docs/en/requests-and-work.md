---
id: requests-and-work
title: Requests and work
description: Send objectives, conversations, and facts; configure mandates, approvals, result schemas, changes, and cancellations.
kind: guide
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/en/docs/requests-and-work/
---

# Requests and work

A **request** is what your application sends to Jarvix. **Work** is what Jarvix does to fulfill that request—talking
to people across channels, waiting for replies, requesting approvals, and returning a structured outcome with evidence.

Work has only two states: `OPEN` and `CLOSED`. When `status` is `OPEN`, `waitingFor` reports what it is waiting on
(`REQUESTER`, `EXTERNAL`, `INTERVENTION`, or `null`).

## Four request kinds

- **`OBJECTIVE`** — hand Jarvix a goal to achieve (for example, collecting three quotes or rescheduling appointments).
  Requires `goal`.
- **`CONVERSATION`** — ask Jarvix to handle a single focused conversation with one person. Requires `goal`.
- **`FACT`** — notify Jarvix of a domain event (for example, an overdue invoice) so an enabled capability that wakes on
  `APPLICATION_FACT` reacts to it. Requires `fact`.
- **`MESSAGE`** — send a text word for word, once, to one `person` in private or to one `groupId`, with `texts` in 1 to
  10 languages (picked for the conversation's language, or the tenant's default). Opens no work (`work: []`).

## Send an objective

Send `POST https://api.agentjarvix.com/v1/tenants/{externalTenantId}/requests`. Re-sending the same `externalRequestId`
is idempotent and returns `200 OK` with the existing work instead of creating a duplicate (`201 Created` on first send).
Make sure any capability referenced in `capabilitySettings` (such as `negotiation` below) is enabled on the tenant. The
first time you name a person, include `addresses`; `approver` takes only an ID of someone already known or named in the
same request. Because this sample omits `people`, finding painters requires a connected service (such as `providers`),
or you can pass candidate contacts in `people`:

```ts
const response = await fetch(
  "https://api.agentjarvix.com/v1/tenants/northside-fitness/requests",
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.JARVIX_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      kind: "OBJECTIVE",
      externalTenantId: "northside-fitness",
      externalRequestId: "storefront-painting",
      goal: "Get three quotes to paint the storefront by Friday",
      onBehalfOf: {
        externalPersonId: "gym-owner",
        name: "Dana Reed",
        addresses: [{ channel: "WHATSAPP", address: "+12125550199" }],
      },
      approver: { externalPersonId: "gym-owner" },
      capabilitySettings: { negotiation: { limits: "Up to $3,000" } },
      deadline: "2027-01-08T18:00:00-05:00",
      resultSchema: {
        type: "object",
        properties: {
          quotes: {
            type: "array",
            items: {
              type: "object",
              properties: {
                provider: { type: "string" },
                price: { type: "number" },
                startDate: { type: "string" },
              },
              required: ["provider", "price"],
            },
          },
        },
        required: ["quotes"],
      },
    }),
  },
);

const { work } = await response.json(); // work[0].workId, work[0].status === "OPEN"
```

The response body is `{ work: [...], next: null }` (`FACT` and `MESSAGE` requests start with `work: []`). `PATCH` and `cancel`
return the same `{ work: [...], next: null }` shape.

## Talking with several people

Talking with several people for one objective is built into Jarvix Runtime—it is not a capability to turn on. Pass
candidates in `people` (or let Jarvix discover them via a service); the runtime talks to up to `maximumActiveContacts`
at the same time (tenant default `3`), skips unregistered numbers, keeps each offer separate with its message as
evidence, and politely lets remaining contacts know when one option is chosen.

## Updates, late replies, and quoted messages

- **Updates only when worth telling:** Jarvix sends progress updates only when the person can decide or act on the news
  now, or when it changes what they were told to expect—grouping minor steps into the next message instead of sending
  noisy updates. Replies to what the person wrote, approval requests, urgent matters, requested reminders, and how the
  work ended always go through right away. An initial price waits for the complete offer (within the work's normal
  wait).
- **Late replies after work closes:** When a participant replies after a piece of work has already closed, Jarvix tells
  your application who the work was for and where its updates go—its group, or the person in private—so the late reply
  reaches the right place (falling back to the requester in private if Jarvix can no longer write in that group).
- **Quoted messages identify the request:** When a person replies by quoting a message that Jarvix sent for a
  request—for example answering "done" on one of several similar reminders—Jarvix knows which exact request that quoted
  message came from without having to guess or ask which one.

## Groups and files in a request

- **Writing in groups (`groups`):** Pass up to 20 entries in `groups`, each with `{ groupId, text }`. The work may
  write in those groups, and any message sent to a group is written **only from that `text`**—the rest of the request
  stays private.
- **Sending files (`files`):** Upload the file first with `POST /v1/tenants/{externalTenantId}/files?fileName=...`
  (raw file bytes as the body and the file's MIME type in `Content-Type`), which returns `201 Created` with
  `{ fileId, contentType, byteSize, fileName? }`. Reference uploaded files in `files: [{ fileId, caption? }]` on the
  request (up to 20 files). The Runtime sends request files **only in private chats, never in a group**.

## Mandate and approvals

Every piece of work carries a **mandate** formed by the request and its approvals:

- `onBehalfOf` says who Jarvix represents (when omitted, the work is on behalf of the tenant). Jarvix never represents
  the other side.
- Talking is always free. Each entry in `actions` declares `approval: "FREE"` or `approval: "REQUIRED"` (the default).
  A tenant can require more approvals via `approvalRequirements`, never fewer.
- **Who approves:** Jarvix resolves the approver in this order: (1) the action's `approver`, (2) the tenant's
  `approvalRequirements`, (3) the request's `approver`, and (4) `onBehalfOf`. If none is set, Jarvix emits
  `APPROVAL_REQUESTED` with `waitingFor: null` and waits for your app to call
  `POST /v1/tenants/{externalTenantId}/work/{workId}/approvals/{approvalId}/approver`.
- If `approvalEnabled` is `false` on the tenant, actions that require approval are **never executed**—they do not run
  without an OK.
- An approval covers one exact offer. If the price or terms change, Jarvix asks again. Pre-authorized limits (such as
  `"Up to $3,000"`) only close automatically when the [Negotiation](./capabilities-catalog.md#negotiation) capability
  is enabled.
- Whoever gave an OK can withdraw it (`WITHDRAWN`) before the action executes.

## Contact hours and urgency

By default (`validOutsideHours: false`), Jarvix initiates outbound contact only inside the tenant's `contactHours`.
Setting `validOutsideHours: true` is allowed only when `urgency` is `HIGH` or `EMERGENCY`.

## Changing, cancelling, and closing work

- **Change in flight:** `PATCH /v1/tenants/{externalTenantId}/requests/{externalRequestId}` updates fields such as
  `goal`, `people`, `groups`, `files`, `approver`, `deadline`, `capabilitySettings`, or `resultSchema`.
- **Cancel:** `POST /v1/tenants/{externalTenantId}/requests/{externalRequestId}/cancel` closes the work as `CANCELLED`
  and sends a short message to anyone already contacted saying it is no longer needed. Always send a JSON body—even
  `{}`—with `Content-Type: application/json` (`reason` is optional); sending no body returns `400`.
- **Application confirmation:** Set `needsApplicationConfirmation: true` if your app must confirm completion before
  closing. Jarvix emits `CONFIRMATION_REQUESTED`, and your app replies on
  `POST /v1/tenants/{externalTenantId}/work/{workId}/confirm`.
- **Structured outcome:** When work closes, `WORK_CLOSED` delivers `outcome.result` (`RESOLVED`, `FAILED`, or
  `CANCELLED`), `outcome.summary`, `outcome.data` (matching `resultSchema`, including partial data on failure),
  `outcome.failureReason` (on `FAILED`), and `outcome.evidence` (`REQUESTER_CONFIRMATION`, `PARTICIPANT_CONFIRMATION`,
  or `OBSERVED_RESULT`).

## Next steps

- Handle `WORK_CLOSED` and `APPROVAL_REQUESTED` in [Webhooks](./webhooks.md).
- Inspect every request and work endpoint in the [API reference](./api-reference.md).
