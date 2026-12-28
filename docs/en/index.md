---
id: docs-home
title: Jarvix Documentation
description: Connect Jarvix Runtime to your app over REST, webhooks, MCP, or A2A, and extend it with capabilities and services.
kind: landing
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/en/docs/
---

# Jarvix Documentation

Jarvix is an agent runtime for conversations with people. Send an objective, a single conversation, or a fact from your
application, and Jarvix talks to whoever it takes on WhatsApp, Telegram, Microsoft Teams, Slack, or Discord until the
work is resolved, returning the structured result and evidence to your webhook.

## Start here

- [What is Jarvix](./what-is-jarvix.md) — the agent runtime, the Jarvix family, and how the model works.
- [Quickstart](./quickstart.md) — create an account, configure your first tenant, send an objective, and verify a webhook.
- [Use your coding agent](./coding-agent-skill.md) — one-prompt setup for Claude Code, Grok Build (Cursor), Codex, and Lovable.
- [Channels](./channels.md) — connect WhatsApp (official and Web), Telegram, Microsoft Teams, Slack, and Discord.

## Integrate

- [Tenants](./tenants.md) — isolate customers, contact hours, personality, groups, and capabilities.
- [Requests and work](./requests-and-work.md) — send objectives, conversations, and facts; mandates, approvals, and outcomes.
- [Webhooks](./webhooks.md) — receive signed `WORK_CLOSED` and `APPROVAL_REQUESTED` events with Standard Webhooks.
- [MCP](./mcp.md) — call Jarvix per-tenant over MCP and expose your application's own MCP tools to the runtime.
- [A2A](./a2a.md) — discover a tenant's Agent Card and delegate human-facing work over JSON-RPC.

## Extend and reference

- [Capabilities](./capabilities-overview.md) · [Core catalog](./capabilities-catalog.md) · [Write a capability](./write-a-capability.md)
- [Services](./services-overview.md) — cities, providers, reminders, and finances over MCP.
- [API reference](./api-reference.md) · [Events reference](./events-reference.md)

## The Jarvix family

- **Jarvix (Jarvix Runtime)** — closed-source agent runtime, offered as our hosted service (AI included, pay as you go).
- **[Jarvix SDK](https://github.com/agentjarvix/jarvix-sdk)** (`@agentjarvix/sdk`) — open-source (Apache-2.0) contracts, schemas, and webhook/access helpers (`npm install @agentjarvix/sdk`).
- **[Jarvix Capabilities](https://github.com/agentjarvix/jarvix-capabilities)** — open-source (Apache-2.0) toggleable
  packages of what the agent knows how to do: work with people, understand the owner and their business, and act in the
  real world (in the Agent Plugins format).
- **[Jarvix Services](https://github.com/agentjarvix/jarvix-services)** — open-source (Apache-2.0) multi-tenant MCP services for cities, providers, reminders, and finances.
- **Jarvix Assistant** — the personal assistant on WhatsApp built with Jarvix.

Questions? Write to [contact@agentjarvix.com](mailto:contact@agentjarvix.com).
