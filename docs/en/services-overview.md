---
id: services-overview
title: Services
description: Understand Jarvix Services—multi-tenant MCP services for cities, providers, reminders, and finances.
kind: guide
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/en/docs/services-overview/
---

# Services

**Jarvix Services** are standalone, multi-tenant **MCP** applications that own domain subjects—their data, business
rules, and tests. While Jarvix Runtime owns how to talk with people, Services own the subjects the agent works with.

Jarvix Services work with **any** agent or application, with or without Jarvix Runtime.

## How Services work

- **No built-in agent:** Services never talk to people directly. When something happens in a service—such as a reminder
  coming due—it emits a signed webhook notice (Standard Webhooks) to your application, and your application decides
  whether to ask Jarvix Runtime to talk to the person.
- **Verified OAuth access first:** Every call must carry a valid OAuth 2.0 Bearer JWT in `Authorization: Bearer`.
  Services verify that credential first (returning `401` if missing or invalid) before reading any `x-jarvix-*` header
  (`createAccessVerifier` and `readServiceCaller` in `@agentjarvix/sdk/access`).
- **Multi-tenant from day 0:** Once the caller is verified, `x-jarvix-tenant` (plus `x-jarvix-person` and
  `x-jarvix-group` when relevant) scopes the call using your application's own IDs. One application can never reach
  another's data. See [MCP](./mcp.md) for credential verification and header decoding.
- **MCP revisions (`2026-07-28` and `2025-11-25`):** All four Jarvix Services serve both MCP revisions at the same
  address; your client library chooses the revision with nothing to configure on the server.
- **File passing:** Receipts, PDFs, and spreadsheets pass between Jarvix Runtime and a Service as MCP file resources
  without going through the language model.

## Core Services

| Service | What it owns | Status |
| --- | --- | --- |
| **`cities-of-world`** | World cities, geographic borders, and resolving which city a name refers to (exact matches first, up to 10 candidates, state/country disambiguation). | Core service |
| **`providers`** | Service-provider catalog (Overture businesses and search across catalog, Google Places, and web), per-person history, and blocked providers. Depends on `cities-of-world`. | Core service |
| **`reminders`** | Lists, tasks, reminders, daily summaries, and scheduled routines for a person or a group. Notifies your app when something is due. | Core service |
| **`finances`** | Cashbooks, income/expense movements (double-entry model without exposing accounting jargon), computed balances, summaries, and reimbursement exports. | Core service |

## Reminders, routines, and group next steps

The `reminders` service follows four rules designed for both private and group chats:

- **Group or private:** What starts in a group stays in that group, and what is private stays private. An unassigned
  group reminder arrives as one message in the group and never insists. An assigned reminder (and its assignment
  notice) also goes to the group, naming the assignee; if it insists, repetitions go privately to the assignee only.
  Someone who is not in the group receives theirs in private. People can ask to change where alerts arrive (between
  group and private; for an unassigned reminder, only its creator can move it to private). If Jarvix cannot write in
  the group, the assignee—or the creator when unassigned—receives a private notice.
- **One alert, one message:** Every reminder alert (in private or in a group) goes out as one fixed message with its
  title and notes—no model rewrites it, and the conversation continues normally when the person replies. When a
  reminder insists, Jarvix picks the next time between 15 minutes and 7 days ahead (respecting what the person asks
  about timing, and deferring night-time insistence to the next morning).
- **Routines:** Scheduled routines belong to the `reminders` service (separate from the daily summary). At a set time,
  Jarvix runs a piece of work on its own and sends the result where the routine was asked for—in the group or in
  private, movable on request. It reports only what changed, or sends one short line when nothing is new. In
  conversation, people can view, pause, resume, run now, or delete a routine (personal routines belong only to that
  person; any member controls a group's). Active routines default to 10 per person and 10 per group. A failure is
  reported once while the next run continues; three failures in a row pause the routine, and two runs of the same
  routine never overlap.
- **Group next steps:** When people in a group agree on tasks without addressing Jarvix directly, Jarvix waits for the
  conversation to settle, then sends a single message in the group listing who does what and asks whether to note
  them—saving them only after a yes and telling nobody in private. Small everyday items (such as running out of
  supplies or completing an existing task) stay automatic without asking.

## Using a Service with or without Jarvix Runtime

- **With Jarvix Runtime:** Connect the Service as an MCP server for your application (or for selected tenants). Runtime
  forwards caller context via `x-jarvix-*` headers on every tool call. See [MCP](./mcp.md).
- **Without Jarvix Runtime:** Call the Service directly from your own backend or AI agent over MCP with an OAuth Bearer
  token and `x-jarvix-tenant` header.

## Next steps

- See the exact `x-jarvix-*` caller headers in [MCP](./mcp.md).
- Review how Services and Capabilities complement each other in [Capabilities](./capabilities-overview.md).
