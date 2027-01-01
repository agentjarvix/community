<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/jarvix-logo-dark.svg">
    <img src="./assets/jarvix-logo-light.svg" alt="Jarvix" height="56">
  </picture>
</p>

# Jarvix: the AI agent runtime that gets things done with people

**English** · [Português](README.pt-BR.md) · [Español](README.es.md)

Give your app an agent that gets things done with people. Your software already knows how to work with data and
systems. Now it also knows how to work with people.

Your app sends an objective. Jarvix talks to whoever it takes on **WhatsApp, Telegram, Microsoft Teams, Slack and
Discord**, follows up, negotiates, asks for your OK before it commits, and returns the result to your webhook with
the evidence.

**[agentjarvix.com](https://agentjarvix.com/en/)** · [For devs](https://agentjarvix.com/en/developers/) ·
[Docs](https://agentjarvix.com/en/docs/) · [Capabilities](https://agentjarvix.com/en/capabilities/) ·
[Services](https://agentjarvix.com/en/services/) · [Discussions](https://github.com/agentjarvix/community/discussions) ·
[contact@agentjarvix.com](mailto:contact@agentjarvix.com)

**[Get access →](https://agentjarvix.com/en/#acesso)** Hosted accounts open in order of arrival.

<picture>
  <source media="(max-width: 700px) and (prefers-color-scheme: dark)" srcset="./assets/hero-dark-mobile.png">
  <source media="(max-width: 700px)" srcset="./assets/hero-light-mobile.png">
  <source media="(prefers-color-scheme: dark)" srcset="./assets/hero-dark.png">
  <img src="./assets/hero-light.png" width="100%" alt="An app sends Jarvix the objective 'Find someone to cover Saturday's night shift, 7 pm to 7 am'. Jarvix talks to 15 doctors at once, one conversation each, on WhatsApp, Telegram and Teams. Dr. Lee can't, Dr. Okafor is traveling, Dr. Marina confirms. Jarvix returns WORK_CLOSED to the app's webhook: covered by Dr. Marina, 15 contacted, 4 replied, with her confirmation as evidence.">
</picture>

## What Jarvix does

Any bot can answer questions. Jarvix gets things done that depend on several people, a few days of conversation and
your OK.

| Objective your app sends | What happens | What comes back |
|---|---|---|
| "Find someone to cover Saturday's night shift, 7 pm to 7 am." | Jarvix talks to 15 doctors at once, one conversation each. When the first one accepts, it confirms with them and tells the others the shift is filled. | "Dr. Marina confirmed the shift. 15 contacted, 4 replied." With her confirmation. |
| "Get three quotes to remodel the front desk, up to $4,000, and negotiate." | Asks several suppliers, keeps each proposal separate, negotiates within your limit and asks for your OK on the exact terms. | "Closed with BuildRight for $3,450, in 3 payments. You approved at 2:12 pm." With all three quotes. |
| "Find out who can replace the office server this week and follow up." | Asks the team and providers who can, sets a day and time, chases when it slips and checks at the end. | "Server replaced on Thursday by Rafael. He confirmed and sent a photo." With the evidence. |

Data and systems already have APIs. People don't. Jarvix is the API for the people side of the job.

## How your app connects

```mermaid
flowchart LR
    app["Your app"]
    subgraph ways["Three ways in"]
        rest["REST API + webhooks"]
        mcp["MCP"]
        a2a["A2A"]
    end
    jarvix(["Jarvix Runtime"])
    channels["WhatsApp · Telegram · Teams<br/>Slack · Discord"]
    people(("People"))
    app --> rest & mcp & a2a
    rest & mcp & a2a --> jarvix
    jarvix <--> channels <--> people
    jarvix -. "WORK_CLOSED: result + evidence, signed" .-> app
    classDef jx fill:#FF4D17,stroke:#FF4D17,color:#111110
    class jarvix jx
```

| | |
|---|---|
| **REST API + webhooks** | Send an objective, get signed events back (`WORK_CLOSED`, with outcome and evidence). [Quickstart](https://agentjarvix.com/en/docs/quickstart/) · [Webhooks](https://agentjarvix.com/en/docs/webhooks/) |
| **MCP** | Let your coding agent or AI app hand conversations to Jarvix as a tool. [MCP guide](https://agentjarvix.com/en/docs/mcp/) |
| **A2A** | Agent-to-agent: your agent delegates the human side of the job to Jarvix. [A2A guide](https://agentjarvix.com/en/docs/a2a/) |

Multi-tenant from day one: mandates, approvals, memory per person and group, one agent per app. Through the API, your
app manages its customers (tenants), their people and groups, and the work.

## One piece of work, from start to end

```mermaid
sequenceDiagram
    participant App as Your app
    participant J as Jarvix
    participant P as People
    participant O as You (the owner)
    App->>J: Objective: goal, deadline, resultSchema
    J->>P: Opens one conversation per person
    P-->>J: Replies, proposals, questions
    Note over J,P: Waits days if needed and follows up when someone goes quiet
    J->>O: Asks for your OK on the exact terms
    O-->>J: Approved
    J->>P: Confirms with the chosen one and closes the other contacts
    J-->>App: WORK_CLOSED: result in your shape, with the evidence
```

## A short example

To get in, [request access](https://agentjarvix.com/en/#acesso). Your account comes with an application key, used as
`JARVIX_TOKEN`, and the secret that signs your webhooks. Then send an objective:

```bash
curl -X POST "$JARVIX_URL/v1/tenants/northside-fitness/agents/front-desk/requests" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "kind": "OBJECTIVE",
    "externalTenantId": "northside-fitness",
    "externalAgentId": "front-desk",
    "externalRequestId": "storefront-painting",
    "goal": "Get three quotes to paint the storefront by Friday",
    "onBehalfOf": {
      "externalPersonId": "gym-owner",
      "name": "Dana Reed",
      "addresses": [{ "channel": "WHATSAPP", "address": "+12125550199" }]
    },
    "resultSchema": {
      "type": "object",
      "properties": {
        "quotes": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": { "provider": { "type": "string" }, "price": { "type": "number" } },
            "required": ["provider", "price"]
          }
        }
      },
      "required": ["quotes"]
    }
  }'
```

Jarvix finds the painters through the providers service, or you list them in `people`. When the work ends, your
webhook receives a signed `WORK_CLOSED` (trimmed here), with the result in `payload.work.outcome`:

```json
{
  "event": "WORK_CLOSED",
  "workId": "0193f1a2-7c4e-7b1d-9a5e-3f2b8c6d4e10",
  "payload": {
    "work": {
      "status": "CLOSED",
      "outcome": {
        "result": "RESOLVED",
        "evidence": { "type": "PARTICIPANT_CONFIRMATION" },
        "data": {
          "quotes": [
            { "provider": "Brightline Painting", "price": 2400 },
            { "provider": "Hudson Coatings", "price": 2850 },
            { "provider": "Main Street Painters", "price": 2990 }
          ]
        }
      }
    }
  }
}
```

Other fields shape the work: `people` (whom to talk to), `approver` (who gives the OK), `capabilitySettings` (limits,
such as how far a negotiation goes) and `deadline`. How many people Jarvix talks to at once is a tenant setting,
`maximumActiveContacts`. The
[quickstart](https://agentjarvix.com/en/docs/quickstart/) goes from the tenant to the signature check, and
[Requests and work](https://agentjarvix.com/en/docs/requests-and-work/) covers mandates, approvals and changes.

## What a conversation looks like

<picture>
  <source media="(max-width: 700px) and (prefers-color-scheme: dark)" srcset="./assets/conversation-dark-mobile.png">
  <source media="(max-width: 700px)" srcset="./assets/conversation-light-mobile.png">
  <source media="(prefers-color-scheme: dark)" srcset="./assets/conversation-dark.png">
  <img src="./assets/conversation-light.png" width="100%" alt="Two chats from an invented gym, Momentum Fitness. In the first, on WhatsApp, Jarvix asks Hudson Coatings to paint the storefront by Friday; they ask $640, Jarvix asks for $550, they offer $570, and Jarvix agrees pending the owner's OK. Note: asked $640, limit $600, agreed at $570, waiting for your OK. In the second, on Telegram, Jarvix sends Sam, the owner, three quotes: Brightline $480, Hudson $570, Main Street $595. Sam picks Hudson, and Jarvix confirms $570 starting tomorrow at 8 am and sends the result to the app with the evidence.">
</picture>

Momentum Fitness, Hudson Coatings and Sam are invented. Jarvix negotiates within the limit you set, asks for your OK
on the exact terms, and keeps every quote as evidence.

## Capabilities and services

```mermaid
flowchart TB
    agent(["Your Jarvix agent"])
    subgraph caps["Capabilities: what it knows how to do"]
        people["Work with people<br/>follow-up · announcement with confirmation · interview<br/>negotiation · delegated conversations · handoff to your team · images"]
        business["Understand the owner and the business<br/>business information · media reading · learning"]
        world["Act in the real world<br/>web search · its own computer · phone calls · email<br/>calendar · purchases and payments · world signals"]
    end
    subgraph svcs["Services: subjects ready over MCP"]
        services["reminders · finances · service providers · cities of the world"]
    end
    agent --> people & business & world
    agent --> services
    classDef jx fill:#FF4D17,stroke:#FF4D17,color:#111110
    class agent jx
```

**Capabilities** are what the agent knows how to do. They work on three fronts:
- **Work with people:** follow-up, announcement with confirmation, interview, negotiation, delegated conversations,
  handoff to your team and images.
- **Understand the owner and the business:** business information, media reading (voice notes, photos, PDFs) and
  learning.
- **Act in the real world:** web search, its own computer (isolated for each customer and person, billed separately),
  phone calls, email, calendar, purchases and payments, and world signals.

Each agent turns them on and off for each customer of your app. They're skills on steroids: instructions plus tools,
triggers, limits, approval and typed results, in the open Agent Plugins format.
[See the catalog](https://agentjarvix.com/en/capabilities/).

**Services** know a subject and offer ready-made functions over MCP: reminders, finances, service providers and cities
of the world. Jarvix calls them on its own, and any agent that speaks MCP can use them.
[See the services](https://agentjarvix.com/en/services/).

## Hosted

No servers and no AI provider keys: the AI is included. You pay for what you use.

## Open pieces

| Project | What it is | Status |
|---|---|---|
| **[Jarvix SDK](https://github.com/agentjarvix/jarvix-sdk)** | Contracts and types to integrate and to write capabilities. `npm i @agentjarvix/sdk` | Open source (Apache-2.0) |
| **[Jarvix Capabilities](https://github.com/agentjarvix/jarvix-capabilities)** | What the agent knows how to do, in the open Agent Plugins format. | Open source (Apache-2.0) |
| **[Jarvix Services](https://github.com/agentjarvix/jarvix-services)** | Ready-made MCP services: cities, providers, reminders, finances. Work with any agent. | Open source (Apache-2.0) |
| **[Jarvix Docs](docs/)** | The source of the public documentation. | Public |

The Jarvix Runtime itself is closed source and runs hosted.

## Built with Jarvix

- **[Jarvix Assistant](https://agentjarvix.com/en/assistant/)**: a personal assistant on WhatsApp that solves everyday
  problems, keeps reminders and tracks expenses. [Talk to it on WhatsApp](https://wa.me/554531978883).
- **[Keuron](https://keuron.ai)**: alerts one physician after another when a critical finding comes up, until someone
  takes it.
- **[Asaph](https://agentasaph.com)**: confirms on WhatsApp who's playing on Sunday and lets the others know.
- **Treinaldo**: sends membership reminders, confirms classes and answers people who want to
  train.
- **[Epeople](https://epeople.com.br)**: brings Jarvix to its healthcare products.
- **[Kavor](https://agentkavor.com)**: visual workspace for coding agents; through Jarvix, the agents talk to you on
  WhatsApp.

## Get involved

| If you want to… | Go here |
|---|---|
| Ask your app's need: something Jarvix should do for your product | [Request from an app](https://github.com/agentjarvix/community/issues/new?template=app-request.yml) |
| Let your coding agent open requests and bug reports | [Ask Jarvix from your coding agent](https://agentjarvix.com/en/docs/coding-agent-skill/#ask-jarvix-from-your-coding-agent) |
| Suggest an idea and discuss it | [Ideas](https://github.com/agentjarvix/community/discussions/categories/ideas) |
| Ask how something works | [Q&A](https://github.com/agentjarvix/community/discussions/categories/q-a) |
| Share what you built with Jarvix | [Show and tell](https://github.com/agentjarvix/community/discussions/categories/show-and-tell) |
| Report a problem you can reproduce | [Bug report](https://github.com/agentjarvix/community/issues/new?template=bug-report.yml) |
| Point out a gap or an error in the docs | [Documentation](https://github.com/agentjarvix/community/issues/new?template=documentation.yml) |
| Follow what's new | [Announcements](https://github.com/agentjarvix/community/discussions/categories/announcements) |
| Report a vulnerability | [Private vulnerability report](https://github.com/agentjarvix/community/security/advisories/new) |

An open idea starts in Discussions, where people can add context and vote. A concrete need goes to the request form.
Security reports always stay private. See how a request moves in [CONTRIBUTING.md](CONTRIBUTING.md).

## Read it in your language

| | English | Português | Español |
|---|---|---|---|
| Site | [agentjarvix.com/en](https://agentjarvix.com/en/) | [agentjarvix.com/pt](https://agentjarvix.com/pt/) | [agentjarvix.com/es](https://agentjarvix.com/es/) |
| For devs | [Developers](https://agentjarvix.com/en/developers/) | [Desenvolvedores](https://agentjarvix.com/pt/desenvolvedores/) | [Desarrolladores](https://agentjarvix.com/es/desarrolladores/) |
| Docs | [Docs](https://agentjarvix.com/en/docs/) | [Documentação](https://agentjarvix.com/pt/docs/) | [Documentación](https://agentjarvix.com/es/docs/) |
| Quickstart | [Quickstart](https://agentjarvix.com/en/docs/quickstart/) | [Início rápido](https://agentjarvix.com/pt/docs/quickstart/) | [Inicio rápido](https://agentjarvix.com/es/docs/quickstart/) |

For AI agents and coding agents: [llms.txt](https://agentjarvix.com/llms.txt) ·
[llms-full.txt](https://agentjarvix.com/llms-full.txt) · every page also has a Markdown version.

## About this repository

This is Jarvix's public community hub: ideas, requests, bugs, questions and announcements. The Jarvix Runtime source
is closed and maintained separately. The source of the documentation lives here too, in [`docs/`](docs/).

Before participating, read [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md),
[SUPPORT.md](SUPPORT.md) and [SECURITY.md](SECURITY.md). Everything posted here is public: never include customer
data, phone numbers, credentials or internal addresses.

