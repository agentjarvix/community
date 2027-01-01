---
id: capabilities-overview
title: Capabilities
description: Learn what Jarvix Capabilities are, how they differ from Services, and how platforms, agents, and requests toggle them.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/en/docs/capabilities-overview/
---

# Capabilities

A **capability** is a modular package of what an agent knows how to do: **work with people**, **understand the owner
and their business**, and **act in the real world**—from following up and negotiating to answering with business
information, working on registered sites, placing phone calls, handling email and calendar, making approved purchases
and payments, and acting on outside signals.

Capabilities are distinct from [Services](./services-overview.md):

| | Capability | Service |
| --- | --- | --- |
| **Role** | What the agent knows how to do: work with people, understand the owner and their business, and act in the real world | A domain subject or shared infrastructure engine, with its own data, rules, and tests |
| **Format** | Agent Plugins (`plugin.json`, `skills/`, optional MCP tools) | Standalone multi-tenant MCP application for any agent |
| **Activation** | Turned on and off per platform, agent, and request | Connected over MCP to a platform, selected agents, or an external stack |
| **Examples** | Follow-up, Negotiation, Interview, Business Information, Media Reading, Learning, Web Search, Browser, Phone Calls, Email, Calendar, Purchases and Payments, External Signals | Cities of World, Providers, Reminders, Finances, Knowledge Base, Web Browser |

Negotiating a price is a capability. The catalog of businesses that sell the service—or the Knowledge Base that indexes
and searches a customer's documents—is a Service.

## What is not a capability

Talking with several people for one objective (`maximumActiveContacts`), asking the tenant's team when the agent does
not know an answer (**Team Help**), participating in groups (`groupsEnabled`), requesting approvals (`approvalEnabled`),
toggling work (`workEnabled`) or memory (`memoryEnabled`), and choosing whom to answer (`answers`) are built into Jarvix
Runtime. They are agent settings or always-on behavior, not capabilities to install or turn on.

## Three kinds of capabilities

- **Core (`CORE`)** — built and maintained by the Jarvix team and run inside the Runtime process. See the
  [Capabilities catalog](./capabilities-catalog.md).
- **Platform (`PLATFORM`)** — instruction-only capabilities registered by your platform via
  `PUT /v1/capabilities/{name}`. They hold your product's domain instructions and are visible only to your platform's
  tenants and agents.
- **Community (`COMMUNITY`)** — capabilities in the Agent Plugins format that run in isolated processes with declared
  `access`. To propose or publish a community capability, start a discussion in
  [Ideas](https://github.com/agentjarvix/community/discussions/categories/ideas).

## Turning capabilities on and off

Activation flows top-down across three levels:

1. **Platform** defines which installed capabilities its agents are allowed to use (`PUT /v1/capabilities/{name}/allowed`
   and `DELETE /v1/capabilities/{name}/allowed`) and fills any required model aliases.
2. **Agent** enables or disables individual capabilities—and overrides their settings or adds a `rule`—via
   `PATCH /v1/tenants/{externalTenantId}/agents/{externalAgentId}` under `capabilities` (inspectable via
   `GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/capabilities`).
3. **Request** may narrow the active set with `capabilities` or override settings for that work with
   `capabilitySettings`.

If a capability declares `requires`, enabling it automatically enables the capabilities it needs (for example,
enabling [Notice with Confirmation](./capabilities-catalog.md#notice-with-confirmation) also enables
[Follow-up](./capabilities-catalog.md#follow-up)). Turning off a required capability while a dependent capability
remains enabled is refused, and the refusal names the capability that needs it. Turning off a capability lets work
already in progress finish with it, or your app can settle open work via
`POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/settle`.

## Next steps

- Browse capabilities in the [Capabilities catalog](./capabilities-catalog.md).
- Build and register a capability in [Write a capability](./write-a-capability.md).
