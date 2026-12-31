---
id: capabilities-catalog
title: Capabilities catalog
description: Reference for Jarvix capabilities across working with people, understanding the owner and their business, and acting in the real world.
kind: reference
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/en/docs/capabilities-catalog/
---

# Capabilities catalog

Jarvix capabilities are modular packages that teach the agent what it knows how to do across three fronts: **working
with people**, **understanding the owner and their business**, and **acting in the real world**. Each tenant turns on
only the capabilities it needs.

Talking with several people for one objective is built into the Runtime itself (controlled by `maximumActiveContacts`
on the tenant) and is not a capability.

## Working with people

### Follow-up

Writes again automatically at the right moment when someone has not replied or when an open piece of work needs
attention. Insistence cadence and limits follow the tenant's or request's settings, insisting at most three more times
without an answer. A follow-up about one person that started in a group goes to that group while the person is in it
(otherwise in private, and movable in either direction on request). When a case moves to a new date, the new follow-up
replaces the earlier follow-ups scheduled for the previous date, while follow-ups for other commitments in the same
case stay intact. Follow-up does not insist on work opened by `Delegated Conversations` unless configured otherwise.

### Delegated Conversations

Lets someone in a conversation ask Jarvix to tell, ask, or settle something with another person (for example, "tell
Lucas the rehearsal moved to 8 pm"). Opens its own focused work and reports the outcome—and any late reply after the
work closes—back where the request was made (to the group when asked there, or in private).

### Notice with Confirmation

Sends the same announcement to a list of people—with each person's name in the greeting—and tracks who confirmed
(`CONFIRMED`), who cannot (`CANNOT`), and who has not answered yet via `PARTICIPANT_CHANGED` events.

### Interview

Conducts a natural conversation to gather structured information requested by your application (such as onboarding
settings or sign-up details). Asks only what is missing, a little at a time, reuses what the person already said, and
never invents data.

### Negotiation

Allows Jarvix to close an offer with the other side without asking again when the offer stays within pre-approved
limits (for example, `capabilitySettings: { negotiation: { limits: "Up to $3,000" } }`). Without Negotiation enabled,
Jarvix always presents the exact offer and waits for an explicit OK. Jarvix never reveals your negotiation limit to the
other side.

### Human Handover

Passes a conversation to someone on the tenant's team strictly following the application's rules: when to hand over, to
whom, who comes next, and who can return the conversation. Emits `CONVERSATION_WITH_TEAM` with a handoff summary and
stays silent in that chat until the conversation is returned (`CONVERSATION_BACK`).

### Images

Replies with a rendered image—such as a formatted list, table, or chart—when a visual summary reads better than plain
text in a chat channel.

## Understanding the owner and their business

### Business Information

Answers using what the owner and authorized team registered for the business: hours, prices, documents, policies, and
rules (such as maximum discounts). Searches facts and documents when needed while always keeping business rules in
context, and asks the application for live data such as open time slots.

When studying a business's sites and documents (**Business Knowledge**), the study runs in two passes (key pages such
as home, about, and prices first, then the rest), verifies every extracted statement against its exact quoted passage,
and keeps proposals separate until the owner confirms them (value limits are never taken from a page without asking).
Across multiple Runtime pods, only one pod runs a given study at a time, another picks up from unread parts if the
first stops, and turning the tenant off stops an active study cleanly.

### Media Reading

Listens to voice notes and audio, inspects photos, and reads PDFs sent in conversations. When turned off for a tenant,
Jarvix tells people that it reads text only.

### Learning

Learns from recorded outcomes how the owner prefers to work and what succeeds with their customers—such as approach
preferences, timing, and what to ask beforehand—while staying isolated to the tenant and never granting permission to
act without required approvals.

## Acting in the real world

### Web Search

Looks up public information on the internet during a conversation when Jarvix needs facts not provided by your
application or connected services.

### Browser

Acts on websites on the person's behalf even when there is no API: pulling a duplicate bill, booking with a public
office, opening a utility ticket, or tracking a delivery.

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
