---
id: capabilities-catalog
title: Capabilities catalog
description: Reference for Jarvix capabilities across working with people, understanding the owner and their business, and acting in the real world.
kind: reference
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/en/docs/capabilities-catalog/
---

# Capabilities catalog

Jarvix capabilities are modular packages that teach an agent what it knows how to do across three fronts: **working with
people**, **understanding the owner and their business**, and **acting in the real world**. Each agent turns on only the
capabilities it needs.

Talking with several people for one objective (`maximumActiveContacts` on the agent) and asking the tenant's team when
the agent does not know an answer (**Team Help**) are built into the Runtime itself and are not capabilities.

## Working with people

### Follow-up

Writes again automatically at the right moment when someone has not replied or when an open piece of work needs
attention. The agent or the request sets the insistence cadence and limit; without a choice, Follow-up sends at most
three more messages after the first without an answer. A follow-up about one person that started in a group goes to
that group while the person is in it (otherwise in private, and movable in either direction on request). When a case
moves to a new date, the new follow-up replaces the earlier follow-ups scheduled for the previous date, while
follow-ups for other commitments in the same case stay intact. Follow-up does not insist on work opened by
`Delegated Conversations` unless configured otherwise.

### Delegated Conversations

Lets someone in a conversation ask Jarvix to tell, ask, or settle something with another person (for example, "tell
Lucas the rehearsal moved to 8 pm"). Opens its own focused work and reports the outcome—and any late reply after the
work closes—back where the request was made (to the group when asked there, or in private).

### Notice with Confirmation

Sends the same announcement to a list of people—with each person's name in the greeting—and tracks who confirmed
(`CONFIRMED`), who cannot (`CANNOT`), and who has not answered yet via `PARTICIPANT_CHANGED` events.

### Interview

Conducts a natural conversation to gather structured information requested by your application (such as agent onboarding
settings or sign-up details). Asks only what is missing, a little at a time, reuses what the person already said, and
never invents data.

### Negotiation

Allows Jarvix to close an offer with the other side without asking again when the offer stays within pre-approved
limits (for example, `capabilitySettings: { negotiation: { limits: "Up to $3,000" } }`). Without Negotiation enabled,
Jarvix always presents the exact offer and waits for an explicit OK. Jarvix never reveals your negotiation limit to the
other side.

### Human Handover

Passes a conversation to someone on the tenant's team strictly following the configured rules: when to hand over, to
whom, who comes next, and who can return the conversation. Emits `CONVERSATION_WITH_TEAM` with a handoff summary and
stays silent in that chat until the conversation is returned (`CONVERSATION_BACK`).

### Images

Replies with a rendered image—such as a formatted list, table, or chart—when a visual summary reads better than plain
text in a chat channel.

## Understanding the owner and their business

### Business Information

Answers from what the owner and authorized team registered for the tenant: confirmed business rules (always kept in the
agent's context) and passages searched in the [`knowledge-base`](./services-overview.md) service—which reads whole
registered sites, the PDFs, Word documents, and spreadsheets those sites link to, files uploaded by the owner (PDFs,
photos, and transcribed audio), and team notes. Every answer names its source and never invents missing facts; when
documents do not answer, the agent says so (or asks the tenant's team via Team Help / directs the person to
`notFoundPlace`), and live changing data such as open time slots is asked of your app.

### Media Reading

Listens to voice notes and audio, inspects photos, and reads PDFs sent in conversations. When turned off on an agent,
Jarvix tells people that it reads text only.

### Learning

Learns from recorded outcomes how the owner prefers to work and what succeeds with their customers—such as approach
preferences, timing, and what to ask beforehand—while staying isolated and never granting permission to act without
required approvals.

## Acting in the real world

### Web Search

Looks up public information on the internet during a conversation when the agent needs facts not provided by your
application or connected services.

### Browser

Works with the websites that the owner registered for the tenant (powered by the [`web-browser`](./services-overview.md)
service), even when those systems have no API. Each registered site combines its address, an optional sealed sign-in
(user, password, and authenticator key, never shown to the model), who may trigger it (`TEAM` or `EVERYONE`), and
plain-text guidance saying what to look up or do there. Each person gets an isolated browser: the agent looks up
information, asks questions or fills one-page forms, checks back when an answer on the site takes hours or days, and
brings the answer back to the same conversation. Before sending anything on a site, it waits for an explicit OK for
that exact page, values, and button—unless the owner allowed that button on the site's action list (and even then, a
free-text field carrying the requester's personal details still waits for an OK).

### Phone Calls

Calls services that answer only by phone, such as customer service lines: navigates menus, waits on hold, handles
transfers, and reports back with a clear summary and reference number.

### Email

Reads bills, receipts, and protocols that arrive by email and writes to companies on the person's behalf.

### Calendar

Places agreed events and visits—such as a technician appointment—directly into the person's calendar.

### Purchases and Payments

Buys a part or pays for a service on the person's behalf with their explicit approval, returning the receipt as
evidence.

### External Signals

Watches signals outside the conversation—such as weather forecasts, utility alerts, approaching due dates, or learned
maintenance cycles—and acts proactively on any open work they affect.

## Next steps

- Learn how capabilities are scoped and toggled in [Capabilities](./capabilities-overview.md).
- Build your own capability in [Write a capability](./write-a-capability.md).
