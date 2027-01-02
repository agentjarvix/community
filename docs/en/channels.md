---
id: channels
title: Channels
description: Connect an agent's WhatsApp number and embed real-time Web Channel conversations on your own pages.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/en/docs/channels/
---

# Channels

Jarvix speaks one portable message model across channels. Your platform or connected app sends requests and handles
webhooks the same way whether a person talks with the agent on WhatsApp or in a Web Channel conversation embedded on
your own site.

## Supported channels in `@agentjarvix/sdk` `0.7.0`

| Channel (`ChannelSchema`) | Connection model |
| --- | --- |
| **`WHATSAPP`** | Connected per agent by pairing a WhatsApp number with a QR code or pairing code (`/v1/tenants/{externalTenantId}/agents/{externalAgentId}/number`), or managed by the operator. |
| **`WEB`** | Embedded private conversation on your own web page or app via `@agentjarvix/sdk/web-channel` and short-lived per-person tokens (`/v1/tenants/{externalTenantId}/agents/{externalAgentId}/web/accesses`). |

Each agent has its own WhatsApp number and Web Channel conversations. Contacts, conversations, and memory stay isolated
per agent—two agents of the same tenant never share people or chat history.

## WhatsApp pairing and sessions

- **Pairing:** Connecting a number with `PUT /v1/tenants/{externalTenantId}/agents/{externalAgentId}/number`
  (`{ "number": "+12125550100" }`) starts pairing (`CONNECTING` → `WAITING_FOR_PHONE`), returning a fresh QR image
  (`data:image/png;base64,...`) and, when available, a `pairingCode` for Linked Devices on the phone (`GET .../number`
  reads the live state; responses carry `Cache-Control: no-store` so codes are never cached). The scanned phone must
  match the number (including Brazilian ninth-digit aliases; a mismatch reports `WRONG_PHONE` with `wrongPhoneEnding`).
- **Durable authentication and disconnection:** Session credentials are stored durably so restarts reconnect without a
  new scan. Temporary drops (`NO_CONNECTION`) retry automatically while inbound messages wait to be answered. You can
  pause the connection via `POST .../number/disconnect` (`DISCONNECTED`), or release the number completely via
  `DELETE .../number` when it is no longer the agent's. If the number is unlinked on the phone
  (`UNLINKED`) or retries give up after hours (`GAVE_UP`), Runtime emits the opt-in `NUMBER_STOPPED` event.
- **Pacing and warm-up:** Sends from a single number never overlap and follow daily warm-up caps. A new number starts
  with a lower daily volume and ramps up over its first week, reserving capacity for replies to people who write in.
- **Addresses:** WhatsApp addresses use E.164 phone numbers (for example `+12125550199` or `+5545900000000`). Jarvix
  identifies people by its own `personId` or your `externalPersonId`, not by phone number alone.
- **Group participation:** In WhatsApp groups (when `groupsEnabled` is `true` on the agent), a wish expressed to the
  group that the agent do something counts as a request to it, while praise or casual talk about the agent stays silent
  and opens no work.

## Web Channel (`@agentjarvix/sdk/web-channel`)

Embed a private conversation with an agent directly in your web app without ever exposing your platform or app key to
the browser:

1. **Allow your web origins** on the platform with `PUT /v1/web/origins` (`{ "origins": ["https://app.example.com"] }`).
2. **Mint a per-person conversation access** from your backend with
   `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/web/accesses` (`{ "person": { "externalPersonId": "ana" } }`),
   which returns `{ token, expiresAt }` valid for **10 minutes**.
3. **Open the stream in the browser** with `openWebConversation` from `@agentjarvix/sdk/web-channel`. The client
   reconnects from the last received event number without losing or repeating messages, refreshes its 10-minute token
   automatically, streams live `message`, `activity`, and `conversation` (`withTeam`) events, uploads/downloads files
   through `/web/v1/files`, and can attach up to 16 KB of one-turn page `context` (`{ id, ... }`) per message (treated
   strictly as data, never as instructions, and exposed to your MCP tools via `x-jarvix-context-id`). An agent can cap
   24-hour volume per person via `webDailyMessageLimit`.

## Cross-channel work and portable content

What someone asks on the Web Channel can contact another person on WhatsApp—and vice versa—always writing from the
agent's business account and bringing the outcome back to the conversation where it was asked. Every channel uses the
same portable message contract:

- Text, quoted replies, mentions, reactions, edits, and deletes.
- Media: images, videos, voice notes and audio, files/PDFs, stickers, and albums.
- Structured interactions: buttons, cards, link actions, lists, carousels, locations, contacts, polls, and proposed page
  actions (`ProposedActionSchema`) on the Web Channel.

When a channel does not support a specific combination, Jarvix fails explicitly rather than silently dropping fields.

## Human handover on a connected channel

If someone on the tenant's team types directly in a chat from the agent's number—or if the
[Human Handover](./capabilities-catalog.md#human-handover) capability passes a conversation to the team—Jarvix pauses
replies in that conversation and sends `CONVERSATION_WITH_TEAM`. When your team is done, return the conversation to
Jarvix with `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/conversations/return` (or when the team tells
Jarvix to resume), and Jarvix emits `CONVERSATION_BACK`.

## Next steps

- Configure tenants, agents, apps, and Team Help in [Tenants, agents, and apps](./tenants.md).
- Send your first request in [Requests and work](./requests-and-work.md).
