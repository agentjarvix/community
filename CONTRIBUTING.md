# Contributing to Jarvix

Jarvix gets better with real cases: a kind of work your app still does by hand, a need that blocks your customers, a
reply that came out wrong. A well-described problem is worth more than a finished solution.

## Choose the right place

| You have… | Go to |
|---|---|
| A concrete need from your app | [Request from an app](https://github.com/agentjarvix/community/issues/new?template=app-request.yml) |
| An open idea you want to discuss | [Ideas](https://github.com/agentjarvix/community/discussions/categories/ideas) |
| A question about how something works | [Q&A](https://github.com/agentjarvix/community/discussions/categories/q-a) |
| Something you built and want to show | [Show and tell](https://github.com/agentjarvix/community/discussions/categories/show-and-tell) |
| A problem you can reproduce | [Bug report](https://github.com/agentjarvix/community/issues/new?template=bug-report.yml) |
| An error or a gap in the docs | [Documentation](https://github.com/agentjarvix/community/issues/new?template=documentation.yml), or a pull request that changes [`docs/`](docs/) |
| A security concern | [Private vulnerability report](https://github.com/agentjarvix/community/security/advisories/new), never in public |

Search before posting. If someone already raised it, vote and add what's missing instead of opening a duplicate.

## Ideas and requests

An **idea** can be open: a problem, a hunch, something people still do by hand. It lives in Discussions, where others
add context and vote.

A **request** is concrete: an app needs something, and you can say what happens while it doesn't exist and whether it
blocks real customers. Ask for the need, not for the mechanism. "Our app needs to confirm appointments with people who
answer only by voice note" helps more than "add a field to the API". When an idea becomes concrete, we turn it into a
request and link the two.

## How a request moves

```mermaid
flowchart LR
    opened["Opened<br/>needs-triage"] --> triage{"Analysed"}
    triage -- "missing detail" --> info["needs-info"]
    info -- "you reply" --> triage
    triage --> exploring["exploring"]
    exploring --> planned["planned"]
    planned --> progress["in-progress"]
    progress --> shipped(["shipped"])
    triage --> notplanned["not-planned"]
    exploring --> notplanned
    classDef jx fill:#FF4D17,stroke:#FF4D17,color:#111110
    class shipped jx
```

| Status | What it means |
|---|---|
| `status: needs-triage` | Waiting for a first look. |
| `status: needs-info` | We need more detail. The issue says what. |
| `status: exploring` | We're studying how to solve it. |
| `status: planned` | Decided, and in the plan. |
| `status: in-progress` | Being built now. |
| `status: shipped` | Available. The issue says where to find it and is closed. |
| `status: not-planned` | Not going ahead. The issue says why and is closed. |

`impact: blocking` marks a request that blocks real customers today. Each issue also gets a `type:` and an `area:`
label (runtime, sdk, capabilities, services, channels, console, docs or assistant).

## What makes a contribution useful

- the real case, described without private data;
- what you expected to happen;
- what you do today instead;
- a minimal example: a sanitized payload, a request ID, a screenshot with invented names.

## Everything here is public

Issues, discussions and pull requests are public and indexed by search engines. Before posting, remove customer data,
people's names, phone numbers, message contents, credentials, tokens, webhook secrets and internal addresses. Every
form asks you to confirm it.

## Pull requests

This repository holds the community pages, forms, images and the public documentation under [`docs/`](docs/), not
product code. Pull requests can improve the docs, the community text, the forms, the diagrams and the images. Keep them
focused and fill in the template.

For changes under `docs/`, follow the editorial rules in [`docs/README.md`](docs/README.md): update all three locales
(`en`, `pt` and `es`), advance `releaseId` in `docs/catalog.yaml` chained to `previousReleaseId`, and run
`pnpm install --frozen-lockfile --ignore-scripts`, `pnpm docs:validate` and `pnpm test`.

Images come in a light and a dark version, with alt text, and no text that exists only inside an image. Diagrams use
Mermaid, so anyone can edit them.

## Licensing

Documentation content under `docs/` is licensed under [CC BY 4.0](docs/LICENSE). Validation scripts and repository
tooling are licensed under [Apache-2.0](LICENSE).

## Language

Maintainers write in English. You can write in English, Portuguese or Spanish.

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
