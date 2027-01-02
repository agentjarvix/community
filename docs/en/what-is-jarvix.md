---
id: what-is-jarvix
title: What is Jarvix
description: Understand Jarvix Runtime, platforms, tenants, agents, and apps, what agents do out of the box, and the Jarvix family.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/en/docs/what-is-jarvix/
---

# What is Jarvix

Jarvix is an agent runtime that talks to people on behalf of your product or business until a piece of work is
resolved. Your application sends an objective, a single conversation, a fact, or a message. The agent handles the
back-and-forth on WhatsApp or on your own web pages, waits days for replies when needed, asks for an OK before
committing, and delivers the structured result and evidence to your webhook.

## Platforms, tenants, agents, and apps

Jarvix organizes every integration into four building blocks:

| Building block | What it is | Examples |
| --- | --- | --- |
| **Platform** | A product that uses Jarvix Runtime and has customers of its own. | A gym management product, a healthcare platform, Jarvix Assistant |
| **Tenant** | One customer of a platform. | One gym, one clinic, one city hall |
| **Agent** | Who talks to people for one tenant. | The reception agent of that gym |
| **App** | A system connected to a tenant, with keys of its own. | The website or booking system of that city hall |

- A platform has many tenants, a tenant has **one or more agents**, and a tenant can connect any number of apps. Each
  belongs to only one parent above it, and every platform and tenant is strictly isolated from every other.
- **Shared across a tenant's agents:** the business knowledge (Knowledge Base sources and registered Sites), confirmed
  business rules, the team that helps answer or approve, connected apps, and the tenant's spending limit.
- **Isolated per agent:** its name, tone, WhatsApp number, contact hours, enabled capabilities, people, groups,
  conversations, work, and memory (plus an optional spending limit of its own). Two agents of the same tenant never see
  each other's people or conversations.
- **Scoped per app:** a connected app acts only for the agents of its tenant that it was granted access to.

## Request, conversation, result

1. **Your platform or app sends a request** to
   `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests` with `kind` set to `OBJECTIVE`,
   `CONVERSATION`, `FACT`, or `MESSAGE`. Jarvix returns `{ work: [...], next: null }` (for example `work[0].workId`
   with `status: "OPEN"`, or `work: []` for a `FACT` or `MESSAGE`).
2. **The agent does the talking**, one-on-one or in groups. It can talk to several people in parallel for one objective,
   follow up, negotiate within declared limits, and emit `APPROVAL_REQUESTED` whenever it needs an OK.
3. **Jarvix closes the work** and delivers `WORK_CLOSED` to your webhook with `outcome.result` (`RESOLVED`, `FAILED`,
   or `CANCELLED`), `outcome.evidence`, and `outcome.data` matching your `resultSchema`.

Work has only two states: `OPEN` and `CLOSED`.

## What the agent does out of the box

- **Multi-contact work and durable memory:** Talks in private with named people and with several people in parallel for
  one objective (up to `maximumActiveContacts`, default `3`), keeps per-person memory (`memoryEnabled`, default `true`)
  that updates when facts change and erases on request, and survives restarts across multi-day waits.
- **Knowledge Base with cited sources:** Reads registered sites end to end—including script-rendered pages and the PDFs,
  Word documents, and spreadsheets those pages link to—alongside PDFs, photos, transcribed audio, and notes sent by the
  owner. Every answer comes strictly from found passages and names its source, never inventing missing facts. When
  `keptDocuments` is enabled on an agent, a person or a group can also ask in chat to keep documents and links of their
  own (up to `keptDocumentsLimit`, default `50`) and get cited answers from them later in their own conversations (not
  inside a work in progress).
- **Registered Sites:** Uses websites registered by the owner (with an optional sealed sign-in and plain-text guidance
  saying what to look up or do there) in an isolated browser per person. Looks up records, asks questions on the site
  and checks back when answers arrive later, and waits for an explicit OK before submitting any form unless the owner
  allowed that button on the site's action list. When `sitesByConversation` is enabled on an agent, a person can also
  ask in chat to use a site they name (always waiting for their OK before sending anything).
- **Team Help:** When a customer asks something the agent does not know—even when no app is connected—the agent tells
  the person it will check, asks the right member of the tenant's team (with the customer's personal details stripped),
  and brings the team's answer back to the conversation.
- **Agent controls:** Per-agent toggles for taking on work (`workEnabled`), remembering people (`memoryEnabled`), group
  participation (`groupsEnabled`), approval enforcement (`approvalEnabled`), speaking on behalf of the business or the
  requester (`speaksFor`), and whom the agent answers in private (`answers`: `ANYONE`, `NAMED`, or `REGISTERED`).

## Business rules stay yours

Who decides, who gets contacted next, after how long, and which actions require an OK belong to your platform, tenant,
or app—never invented by the model. You express rules as confirmed tenant rules, agent settings, request fields, or a
platform capability made of instructions. When a required rule is missing during app work, Jarvix asks via
`QUESTION_ASKED` (and falls back to the tenant's team if the app answers `{ "unknown": true }` or does not reply in
time).

## The Jarvix family

| Component | Role | Licensing and availability |
| --- | --- | --- |
| **Jarvix (Jarvix Runtime)** | The hosted agent runtime. | Closed source. Hosted service (AI included, pay as you go). |
| **[Jarvix SDK](https://github.com/agentjarvix/jarvix-sdk)** | Shared contracts, Zod schemas, Web Channel client, webhook verification, and access helpers (`@agentjarvix/sdk`). | Open source (Apache-2.0; `npm install @agentjarvix/sdk`), pull requests welcome. |
| **[Jarvix Capabilities](https://github.com/agentjarvix/jarvix-capabilities)** | Modular packages of what an agent knows how to do: work with people, understand the owner and their business, and act in the real world (Agent Plugins format). | Open source (Apache-2.0), pull requests welcome. |
| **[Jarvix Services](https://github.com/agentjarvix/jarvix-services)** | Multi-tenant MCP services for cities, providers, reminders, finances, knowledge base, and web browser. | Open source (Apache-2.0), pull requests welcome. |
| **Jarvix Assistant** | Personal assistant on WhatsApp built on Jarvix Runtime (one tenant and one agent serving many people). | Product. |

## Open standards

Jarvix builds on open integration protocols so you never lock your stack into one framework:

- **REST + Standard Webhooks** for backend requests and signed event delivery.
- **MCP** (Model Context Protocol) to call each agent as an MCP server and let Jarvix call your MCP tools or Jarvix Services.
- **A2A** (Agent-to-Agent) Agent Card discovery and JSON-RPC task delegation per agent.
- **App keys & OAuth 2.0** — paste a connected app's key directly in servers and tools, or exchange credentials for short-lived 10-minute Bearer JWTs.
- **Agent Plugins** (`plugin.json` + `skills/`) for capabilities.

## Next steps

- Follow the [Quickstart](./quickstart.md) to create a tenant and agent, send an objective, and verify your webhook.
- Or jump straight to [Use your coding agent](./coding-agent-skill.md) to wire Jarvix into an existing app with one prompt.
