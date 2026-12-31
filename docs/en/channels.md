---
id: channels
title: Channels
description: Connect WhatsApp (official and Web), Telegram, Microsoft Teams, Slack, and Discord and keep tenant sessions healthy.
kind: guide
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/en/docs/channels/
---

# Channels

Jarvix speaks one portable message model across every channel. Your application sends requests and handles webhooks the
same way whether a person replies on WhatsApp, Telegram, Microsoft Teams, Slack, or Discord.

## Supported channels

| Channel | Connection model |
| --- | --- |
| **WhatsApp (Official)** | WhatsApp Business API integration. |
| **WhatsApp (Web)** | Connected by pairing WhatsApp Web with a QR code or pairing code. |
| **Telegram** | Bot connection for direct chats and groups. |
| **Microsoft Teams** | Bot connection for team channels and direct chats. |
| **Slack** | App/bot connection for workspace channels and DMs. |
| **Discord** | Bot connection for server channels and DMs. |

Each tenant connects its own numbers and bots as part of tenant setup. The Runtime contract accepts `WHATSAPP`,
`TELEGRAM`, `TEAMS`, `SLACK`, and `DISCORD`, and contacts, conversations, and memory stay isolated per tenant.

## How WhatsApp pairing and sessions work

- **Pairing:** Registering a WhatsApp number returns a pairing QR code and a pairing code for Linked Devices on the
  phone. The scanned phone must match the registered number (including Brazilian ninth-digit aliases).
- **Durable authentication:** Session credentials are stored durably, so restarts reconnect without requiring a fresh
  scan.
- **Disconnection and logout:** Temporary drops reconnect automatically with backoff while outbound messages remain
  queued. If WhatsApp logs a session out, credentials are cleared, queued messages stay queued (never duplicated), and
  work resumes once the number is paired again.
- **Pacing and warm-up:** Sends from a single number never overlap and follow daily warm-up caps. A new number starts
  with a lower daily volume and ramps up over its first week, reserving capacity for replies to people who write in.
- **Addresses:** WhatsApp addresses use E.164 phone numbers (for example `+12125550199` or `+5545900000000`). Jarvix
  identifies people by its own IDs or your `externalPersonId`, not by phone number alone.
- **Group participation:** In WhatsApp groups, a wish expressed to the group that the assistant do something counts as
  a request to it, while praise or casual talk about the assistant stays silent and opens no work.
- **Message copies and erasure:** The WhatsApp connection keeps a copy of messages sent and received on the number
  separately from the Runtime's conversation store (currently with no automatic expiration deadline). Erasing one
  person in the Runtime does not remove their messages from the WhatsApp connection, and the agent warns the person
  about this before erasing their data.

## Portable content across channels

Every channel translates into the same portable message contract:

- Text, quoted replies, mentions, reactions, edits, and deletes.
- Media: images, videos, voice notes and audio, files/PDFs, stickers, and albums.
- Structured interactions: buttons, cards, link actions, lists, carousels, locations, contacts, and polls.

When a channel does not support a specific combination, Jarvix fails explicitly rather than silently dropping fields.

## Human handover on a connected channel

If someone on the tenant's team types directly in a chat from the tenant's number—or if the
[Human Handover](./capabilities-catalog.md#human-handover) capability passes a conversation to the team—Jarvix pauses
replies in that conversation and sends `CONVERSATION_WITH_TEAM`. When your team is done, return the conversation to
Jarvix with `POST /v1/tenants/{externalTenantId}/conversations/return` (or when the team tells Jarvix to resume), and
Jarvix emits `CONVERSATION_BACK`.

## Next steps

- Configure tenant hours, groups, and team members in [Tenants](./tenants.md).
- Send your first request in [Requests and work](./requests-and-work.md).
