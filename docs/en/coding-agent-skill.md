---
id: coding-agent-skill
title: Use your coding agent
description: Set up Jarvix in your app or scaffold a capability in one prompt with Claude Code, Grok Build (Cursor), Codex, or Lovable.
kind: guide
lastReviewedAt: 2026-12-25
canonicalUrl: https://agentjarvix.com/en/docs/coding-agent-skill/
---

# Use your coding agent

You can wire Jarvix into an existing application—or scaffold a new capability—directly from Claude Code, Grok Build
(formerly Cursor), Codex, or Lovable. Each prompt points your coding agent to `agentjarvix.com/llms.txt` or the
machine-readable Developers page so it reads the exact API contract.

## Add Jarvix to an existing app

Paste this prompt into **Claude Code**, **Grok Build (Cursor)**, or **Codex**:

```text
Add Jarvix to this app.
Read agentjarvix.com/llms.txt and:
1. create my business's agent in Jarvix;
2. connect WhatsApp, Telegram and Discord;
3. have the app send requests (confirm appointments,
   chase replies, notify customers);
4. receive the result on a webhook.
Ask me before any charge.
```

## Build a new app with Lovable

In **Lovable**, a deep link starts a new application, so use this prompt:

```text
Build an app for my business with Jarvix.
Read agentjarvix.com/llms.txt and connect WhatsApp.
The app sends requests to Jarvix (confirm appointments, chase replies, notify customers)
and receives the result on a webhook. Ask me before any charge.
```

## Plan your integration or write a capability

These are the two technical prompts from the Developers page (`/en/developers`):

### Integrate into my app

```text
Read https://agentjarvix.com/en/developers.md and help me work out how to integrate Jarvix into my
app: what I'd send as a request, what result shape I'd ask for and where the webhook would fit in my
code.
```

### Write a capability

```text
Read https://agentjarvix.com/en/developers.md and help me write a Jarvix capability for
[describe what you want the agent to do with people]. Generate the plugin.json and the
skills/work/SKILL.md.
```

## Direct "Open in..." links

If you link to these tools from internal onboarding or scripts, URL-encode the prompt text as `encodedPrompt` and use
these targets. None of the tools submit automatically—the user reviews the prompt and presses Enter.

| Tool | Link pattern |
| --- | --- |
| Claude Code | `claude-cli://open?q={encodedPrompt}` |
| Grok Build (Cursor) | `https://cursor.com/link/prompt?text={encodedPrompt}` |
| Codex | `codex://new?prompt={encodedPrompt}` |
| Lovable | `https://lovable.dev/#prompt={encodedPrompt}` |

## What your coding agent reads

- `https://agentjarvix.com/llms.txt` — index of the released documentation by language.
- `https://agentjarvix.com/en/docs/llms.txt` and `llms-full.txt` — localized document index and full Markdown corpus.
- `https://agentjarvix.com/en/developers.md` — concise technical overview with REST, webhook, MCP, and capability examples.

## Next steps

- Review how [Tenants](./tenants.md), [Requests and work](./requests-and-work.md), and [Webhooks](./webhooks.md) fit together.
- Explore [Write a capability](./write-a-capability.md) to register instruction-only capabilities via API.
