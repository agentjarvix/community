---
id: what-is-jarvix
title: What is Jarvix
description: Understand Jarvix Runtime, the Jarvix product family, the two-state work model, and how business rules stay in your app.
kind: guide
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/en/docs/what-is-jarvix/
---

# What is Jarvix

Jarvix is an agent runtime that talks to people on behalf of your application until a piece of work is resolved. Your
app sends an objective, a single conversation, or a fact. Jarvix handles the back-and-forth on WhatsApp, Telegram,
Microsoft Teams, Slack, or Discord, waits days for replies when needed, asks for approval before committing, and
delivers the structured result and evidence to your webhook.

## Request, conversation, result

1. **Your app sends a request** to `POST /v1/tenants/{externalTenantId}/requests` with `kind` set to `OBJECTIVE`,
   `CONVERSATION`, `FACT`, or `MESSAGE`. Jarvix returns `{ work: [...], next: null }` (for example `work[0].workId`
   with `status: "OPEN"`, or `work: []` for a `FACT` or `MESSAGE`).
2. **Jarvix does the talking**, one-on-one or in groups, across channels. It can talk to several people in parallel for
   one objective, follow up, negotiate within declared limits, and emit `APPROVAL_REQUESTED` whenever it needs an OK.
3. **Jarvix closes the work** and delivers `WORK_CLOSED` to your webhook with `outcome.result` (`RESOLVED`, `FAILED`,
   or `CANCELLED`), `outcome.evidence`, and `outcome.data` matching your `resultSchema`.

Work has only two states: `OPEN` and `CLOSED`.

## What is always on

Some behaviors belong to the core runtime and are always available—they are not capabilities to install:

- Talking in private with the people your application names, and talking with several people at once for one objective
  (up to `maximumActiveContacts`, default `3`).
- Asking your application when a business rule is missing, and asking for approval before executing restricted actions.
- Per-person memory that updates when facts change and erases on request.
- Durable work that survives restarts and waits days for replies.
- Tenant settings for group participation (`groupsEnabled`), approval enforcement (`approvalEnabled`), and answering
  people who write outside any open work (`answersStrangers`).

## Business rules stay in your app

Who decides, who gets contacted next, after how long, and which actions require approval belong to your application,
never to the runtime. You express those rules in tenant settings, in each request, or in an application capability made
of instructions. When a required rule is missing, Jarvix asks your app via `QUESTION_ASKED` instead of inventing one.

## The Jarvix family

| Component | Role | Licensing and availability |
| --- | --- | --- |
| **Jarvix (Jarvix Runtime)** | The agent runtime (`jarvix-runtime`, `@agentjarvix/runtime`). | Closed source. Hosted service (AI included, pay as you go). |
| **[Jarvix SDK](https://github.com/agentjarvix/jarvix-sdk)** | Shared contracts, Zod schemas, webhook verification, and access helpers (`@agentjarvix/sdk`). | Open source (Apache-2.0; `npm install @agentjarvix/sdk`), pull requests welcome. |
| **[Jarvix Capabilities](https://github.com/agentjarvix/jarvix-capabilities)** | What the agent knows how to do: work with people, understand the owner and their business, and act in the real world (Agent Plugins format). | Open source (Apache-2.0), pull requests welcome. |
| **[Jarvix Services](https://github.com/agentjarvix/jarvix-services)** | Multi-tenant MCP services for cities, providers, reminders, and finances. | Open source (Apache-2.0), pull requests welcome. |
| **Jarvix Console** | Web panel for customers of the hosted service to create, configure, and manage agents. | Hosted service. |
| **Jarvix Assistant** | Personal assistant on WhatsApp built on top of Jarvix Runtime. | Product. |

## Hosted Console, plans, and models

- **Free plan:** Every account on the hosted Console starts on the Free plan with **US$5 of usage once per account**,
  **1 connected agent**, and up to **5 invitations in 24 hours**. An agent whose number was never connected does not
  count toward the 1-agent limit; one that was connected counts even after deletion.
- **On/off control on every agent page:** Whether an agent is active stays visible at the top right of every agent page
  in the Console, where the owner can turn it on or off immediately while keeping its configuration and history. For an
  agent that has never been opened, turning it on leads directly to what is still missing.
- **Default models:** Jarvix maintains one default model list (with reserves) shared across the hosted service. The
  Console and every agent created in it follow this default automatically—there is no model choice to manage, and
  updates to the default reach every agent on its next run. Applications with custom setups can still define their own
  models per alias, falling back to the creating application and then to the shared default.

## Open standards

Jarvix builds on open integration protocols so you never lock your stack into one framework:

- **REST + Standard Webhooks** for backend requests and signed event delivery.
- **MCP** (Model Context Protocol) to call Jarvix per-tenant as an MCP server and let Jarvix call your app's tools or Jarvix Services.
- **A2A** (Agent-to-Agent) Agent Card discovery and JSON-RPC task delegation per tenant.
- **Application key & OAuth 2.0** — use your application key directly in servers and tools, or exchange it for short-lived 10-minute Bearer JWTs.
- **Agent Plugins** (`plugin.json` + `skills/`) for capabilities.

## Next steps

- Follow the [Quickstart](./quickstart.md) to create an account and walk through your first integration.
- Or jump straight to [Use your coding agent](./coding-agent-skill.md) to wire Jarvix into an existing app with one prompt.
