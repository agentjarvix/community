---
id: docs-home
title: Jarvix Documentation
description: Connect Jarvix Runtime to your platform or app over REST, webhooks, MCP, or A2A, and extend agents with capabilities and services.
kind: landing
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/en/docs/
---

# Jarvix Documentation

Jarvix is an agent runtime for conversations with people. Send an objective, a single conversation, a fact, or a
message from your platform or connected app, and the tenant's agent talks to whoever it takes on WhatsApp or the web
until the work is resolved, returning the structured result and evidence to your webhook.

## Start here

- [What is Jarvix](./what-is-jarvix.md) — platforms, tenants, agents, and apps, the two-state work model, and what is built into the runtime.
- [Quickstart](./quickstart.md) — connect an app key from the Console (or create tenants and agents as a registered platform), send an objective, and verify a webhook.
- [Use your coding agent](./coding-agent-skill.md) — one-prompt setup for Claude Code, Grok Build (Cursor), Codex, and Lovable.
- [Channels](./channels.md) — connect WhatsApp and embed Web Channel conversations on your own pages.

## Integrate

- [Tenants, agents, and apps](./tenants.md) — isolate customers, manage one or more agents per tenant, connect apps with scoped keys, and register Knowledge Base sources, Sites, and Team Help.
- [Requests and work](./requests-and-work.md) — send objectives, conversations, facts, and messages; mandates, approvals, and outcomes.
- [Webhooks](./webhooks.md) — receive signed `WORK_CLOSED` and `APPROVAL_REQUESTED` events with Standard Webhooks.
- [MCP](./mcp.md) — call Jarvix per-agent over MCP and expose your platform's MCP tools with verified caller headers.
- [A2A](./a2a.md) — discover an agent's Agent Card and delegate human-facing work over JSON-RPC.

## Extend and reference

- [Capabilities](./capabilities-overview.md) · [Core catalog](./capabilities-catalog.md) · [Write a capability](./write-a-capability.md)
- [Services](./services-overview.md) — cities, providers, reminders, finances, knowledge base, and web browser over MCP.
- [API reference](./api-reference.md) · [Events reference](./events-reference.md)

## The Jarvix family

- **Jarvix (Jarvix Runtime)** — closed-source agent runtime, offered as our hosted service (AI included, pay as you go).
- **[Jarvix SDK](https://github.com/agentjarvix/jarvix-sdk)** (`@agentjarvix/sdk`) — open-source (Apache-2.0) contracts, Zod schemas, Web Channel client, and webhook/access helpers (`npm install @agentjarvix/sdk`).
- **[Jarvix Capabilities](https://github.com/agentjarvix/jarvix-capabilities)** — open-source (Apache-2.0) toggleable
  packages of what an agent knows how to do: work with people, understand the owner and their business, and act in the
  real world (in the Agent Plugins format).
- **[Jarvix Services](https://github.com/agentjarvix/jarvix-services)** — open-source (Apache-2.0) multi-tenant MCP services for cities, providers, reminders, finances, knowledge base, and web browser.
- **Jarvix Assistant** — the personal assistant on WhatsApp built with Jarvix.

Questions? Write to [contact@agentjarvix.com](mailto:contact@agentjarvix.com).
