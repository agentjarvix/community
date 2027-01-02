---
id: coding-agent-skill
title: Use your coding agent
description: Set up Jarvix in your app or scaffold a capability in one prompt with Claude Code, Grok Build (Cursor), Codex, or Lovable.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/en/docs/coding-agent-skill/
---

# Use your coding agent

You can wire Jarvix into an existing application—or scaffold a new capability—directly from Claude Code, Grok Build
(formerly Cursor), Codex, or Lovable. Each prompt points your coding agent to `agentjarvix.com/llms.txt` or the
machine-readable Developers page so it reads the exact API contract.

## Add Jarvix to an existing app

First, at `console.agentjarvix.com`, create the account and the agent, connect WhatsApp and create the app's key. Your
coding agent will also need the agent's address, which is under **Connected apps**. Creating tenants over the API is
only for a platform registered by Jarvix.

Paste this prompt into **Claude Code**, **Grok Build (Cursor)**, or **Codex**:

```text
Add Jarvix to this app.
I already created the account and the agent at console.agentjarvix.com
and connected WhatsApp there.
Read agentjarvix.com/llms.txt and:
1. have the app send requests to the agent (confirm appointments,
   chase replies, notify customers);
2. receive the result on a webhook, verifying the signature.
The app's key is in the secrets as JARVIX_TOKEN.
If it isn't there, ask me to add it. Never ask me to paste it here.
The agent's address is under Connected apps, in the panel. Ask me for it if you need it.
Ask me before any charge.
```

## Build a new app with Lovable

In **Lovable**, a deep link starts a new application, so use this prompt:

```text
Build an app for my business with Jarvix.
I already created the account and the agent at console.agentjarvix.com and connected WhatsApp there.
Read agentjarvix.com/llms.txt. The app sends requests to the agent (confirm appointments, chase replies, notify customers)
and receives the result on a webhook. The app's key goes in the secrets as JARVIX_TOKEN:
ask me to add it there, never to paste it here.
The agent's address is under Connected apps, in the panel. Ask me for it if you need it. Ask me before any charge.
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

## Ask Jarvix from your coding agent

Paste this block into your project's `AGENTS.md` or `CLAUDE.md`. From then on, when your app needs something Jarvix
doesn't do, or hits an error in it, your coding agent opens an issue in
[`agentjarvix/community`](https://github.com/agentjarvix/community). The block stays in English, the language of the
issues.

```markdown
## Requests to Jarvix

When this project needs something Jarvix doesn't do, or finds an error in it,
open an issue at https://github.com/agentjarvix/community.

- First, check whether it already exists:
  `gh issue list -R agentjarvix/community --state all --search "<subject>"`. If it does, comment there.
- One issue per need, in English, with `gh issue create -R agentjarvix/community`.
  Start the title with `[Request]` for a need or `[Bug]` for an error.
- Without `gh`, give the person the form to fill in:
  https://github.com/agentjarvix/community/issues/new?template=app-request.yml for a request,
  https://github.com/agentjarvix/community/issues/new?template=bug-report.yml for a bug.
- In a request, say what the app needs, what happens without it, whether it blocks real customers,
  and how to know that it is solved.
- In a bug, say what happened, what you expected and how to reproduce it.
- Describe the need, not the solution.
- The repository is PUBLIC: no customer names or data, phone numbers, conversations, passwords,
  keys or internal addresses. Leave out this project's name if it isn't public.
- Before you publish, show the person the text and wait for their OK.
- Security problems don't go in an issue: follow
  https://github.com/agentjarvix/community/blob/main/SECURITY.md.
- The answer comes in the issue itself.
```

It uses the GitHub CLI (`gh`), signed in. Without it, open the
[request form](https://github.com/agentjarvix/community/issues/new?template=app-request.yml) or the
[bug report](https://github.com/agentjarvix/community/issues/new?template=bug-report.yml) yourself. The answer comes in
the issue, and not every request becomes part of Jarvix.

## What your coding agent reads

- `https://agentjarvix.com/llms.txt` — index of the released documentation by language.
- `https://agentjarvix.com/en/docs/llms.txt` and `llms-full.txt` — localized document index and full Markdown corpus.
- `https://agentjarvix.com/en/developers.md` — concise technical overview with REST, webhook, MCP, and capability examples.

## Next steps

- Review how [Tenants, agents, and apps](./tenants.md), [Requests and work](./requests-and-work.md), and [Webhooks](./webhooks.md) fit together.
- Explore [Write a capability](./write-a-capability.md) to register instruction-only platform capabilities via API.
