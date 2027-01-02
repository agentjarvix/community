---
id: services-overview
title: Services
description: Understand Jarvix Services—multi-tenant MCP services for cities, providers, reminders, finances, knowledge base, and web browser.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/en/docs/services-overview/
---

# Services

**Jarvix Services** are standalone, multi-tenant **MCP** applications that own domain subjects and shared engines—their
data, business rules, and tests. While Jarvix Runtime owns how to talk with people, Services own the subjects and
sources the agent works with.

Jarvix Services work with **any** agent or application, with or without Jarvix Runtime.

## How Services work

- **No built-in agent:** Services never talk to people directly. When something happens in a service—such as a reminder
  coming due—it emits a signed webhook notice (Standard Webhooks) to your application, and your application decides
  whether to ask Jarvix Runtime to talk to the person.
- **Verified OAuth access first:** Every call must carry a valid OAuth 2.0 Bearer JWT in `Authorization: Bearer`.
  Services verify that credential first (returning `401` if missing or invalid) before reading any `x-jarvix-*` header
  (`createAccessVerifier`, `readServiceCaller`, and `readPlatformCaller` in `@agentjarvix/sdk/access`).
- **Multi-tenant from day 0:** Once the caller is verified, `x-jarvix-platform`, `x-jarvix-tenant`, and `x-jarvix-agent`
  (plus `x-jarvix-person` and `x-jarvix-group` when relevant) scope the call using your platform's own IDs. One platform
  or tenant can never reach another's data. See [MCP](./mcp.md) for credential verification and header decoding.
- **MCP revisions (`2026-07-28` and `2025-11-25`):** Jarvix Services serve both MCP revisions at the same address; your
  client library chooses the revision with nothing to configure on the server.
- **File passing:** Receipts, PDFs, and spreadsheets pass between Jarvix Runtime and a Service as MCP file resources
  without going through the language model.

## Core Services

| Service | What it owns | Status |
| --- | --- | --- |
| **`cities-of-world`** | World cities, geographic borders, and resolving which city a name refers to (exact matches first, up to 10 candidates, state/country disambiguation). | Core service |
| **`providers`** | Service-provider catalog (Overture Maps businesses and unified search across the catalog, places directories, and the web), per-person history, and blocked providers. Depends on `cities-of-world`. | Core service |
| **`reminders`** | Lists, tasks, reminders, daily summaries, and scheduled routines for a person or a group. Notifies your app when something is due. | Core service |
| **`finances`** | Cashbooks, income/expense movements (double-entry model without exposing accounting jargon), computed balances, summaries, and reimbursement exports. | Core service |
| **`knowledge-base`** | Reads entire registered sites (including script-rendered pages via `web-browser` and the PDFs, Word documents, and spreadsheets they link to), files sent by the owner (PDFs up to 200 pages and 25 MB, photos, and transcribed audio), and team notes. Divides documents by structure into versioned passages re-checked on schedule so answers cite their exact source. | Core service |
| **`web-browser`** | Opens script-rendered web pages in clean browser sessions (reaching only public `http`/`https` addresses, with separate queues for live conversations and background site reading) and runs isolated per-person browser visits on registered sites. | Core service |

## Knowledge Base and registered Sites

`knowledge-base` and `web-browser` work together so an agent can both **answer from what a business has written** and
**use the systems the owner registered**:

- **Reading ahead and citing sources:** When the owner registers a site or uploads files, `knowledge-base` reads every
  linked page and supported file within that site ahead of time—opening script-rendered pages through `web-browser`
  when plain fetching comes back empty—and keeps versioned passages by document structure. At question time, the agent
  answers strictly from found passages and names the exact source (never completing a missing answer from general
  knowledge; unanswered questions are recorded and routed to the agent's `notFoundPlace`).
- **Declaring the Knowledge Base's read actions (`PUT /v1/actions`):** With the server registered as `knowledge-base`,
  your platform must declare `knowledge-base_search`, `knowledge-base_read`, `knowledge-base_read_document`, and
  `knowledge-base_list_documents` in `PUT /v1/actions`, each with `approval: "FREE"` and
  `runs: ["CONVERSATION", "WORK"]`. All four tools only read; without this declaration, every search requires an OK and
  does not run in a conversation, so the agent never answers from the Knowledge Base. Because `PUT /v1/actions` replaces
  the platform's entire list, send these four together with your platform's other actions:

  ```json
  {
    "actions": [
      {
        "name": "knowledge-base_search",
        "description": "Searches the customer's documents and sites for what answers the question.",
        "approval": "FREE",
        "runs": ["CONVERSATION", "WORK"]
      },
      {
        "name": "knowledge-base_read",
        "description": "Reads a passage that the search returned, with its source.",
        "approval": "FREE",
        "runs": ["CONVERSATION", "WORK"]
      },
      {
        "name": "knowledge-base_read_document",
        "description": "Reads a whole document of the business, page by page.",
        "approval": "FREE",
        "runs": ["CONVERSATION", "WORK"]
      },
      {
        "name": "knowledge-base_list_documents",
        "description": "Lists the documents of the business that this agent may read.",
        "approval": "FREE",
        "runs": ["CONVERSATION", "WORK"]
      }
    ]
  }
  ```

- **Documents and links kept in conversation (`keptDocuments`):** When an agent turns `keptDocuments` on, a person or a
  group can explicitly ask in chat to keep a file (PDF up to 200 pages, Word, Excel, or JPEG/PNG photo, up to 25 MB;
  links only when the agent uses its own file storage) or a web link (up to `keptDocumentsLimit`, default `50`), list
  what is kept, or forget it. What someone asks to keep answers in conversations, and not inside a work in progress.
  Kept sources stay strictly isolated in `knowledge-base`: private items answer only that person in private, group items
  answer that group and its current members in private, none appear in the tenant's business sources, and forgetting an
  item or erasing the person, group, or agent erases its passages.
- **Using a registered site:** A site is registered once with its address, an optional sealed sign-in (user, password,
  and authenticator key, never exposed to the model), whether it serves `TEAM` only or `EVERYONE`, and up to 4,000
  characters of plain-text guidance saying what to look up or do there. Each person gets an isolated browser session:
  the agent looks things up, submits one-page forms or leaves questions and checks back later for answers, and brings
  the result back to the same conversation. Submitting anything waits for an explicit OK for that exact page, fields,
  and button unless the owner allowed that button on the site's action list (and still waits for an OK whenever a
  free-text field contains the requester's personal details).

## Reminders, routines, and group next steps

The `reminders` service follows four rules designed for both private and group chats:

- **Group or private:** What starts in a group stays in that group, and what is private stays private. An unassigned
  group reminder arrives as one message in the group and never insists. An assigned reminder (and its assignment
  notice) also goes to the group, naming the assignee; if it insists, repetitions go privately to the assignee only.
  Someone who is not in the group receives theirs in private. People can ask to change where alerts arrive (between
  group and private; for an unassigned reminder, only its creator can move it to private). If Jarvix cannot write in
  the group, the assignee receives a private notice.
- **One alert, one message:** Every reminder alert (in private or in a group) goes out as one fixed message with its
  title and notes, and the conversation continues normally when the person replies. When a reminder insists, Jarvix
  picks the next time between 15 minutes and 7 days ahead—including at night—while respecting what the person asks
  about timing.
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

- **With Jarvix Runtime:** Connect the Service as an MCP server on your platform (and optionally select which services
  each agent uses via `services`). Runtime forwards caller context via `x-jarvix-*` headers on every tool call. See
  [MCP](./mcp.md).
- **Without Jarvix Runtime:** Call the Service directly from your own backend or AI agent over MCP with an OAuth Bearer
  token and `x-jarvix-platform`, `x-jarvix-tenant`, and `x-jarvix-agent` headers.

## Next steps

- See the exact `x-jarvix-*` caller headers in [MCP](./mcp.md).
- Review how Services and Capabilities complement each other in [Capabilities](./capabilities-overview.md).
