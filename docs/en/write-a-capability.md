---
id: write-a-capability
title: Write a capability
description: Build and register an Agent Plugins capability with plugin.json, skills/work/SKILL.md, and the Capabilities API.
kind: tutorial
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/en/docs/write-a-capability/
---

# Write a capability

If you can write clear instructions for a teammate, you can write a Jarvix capability. Capabilities follow the open
**Agent Plugins** format (`plugin.json` plus `skills/{name}/SKILL.md`), with Jarvix-specific metadata under
`extensions["com.agentjarvix"]`.

## Two files for a community capability

Community capabilities use this two-file Agent Plugins structure:

```text
satisfaction-survey/
├── plugin.json
└── skills/
    └── work/
        └── SKILL.md
```

### 1. Describe the capability in `plugin.json`

```json
{
  "name": "satisfaction-survey",
  "version": "0.1.0",
  "description": "After the service is done, asks the customer whether they were satisfied, and returns the score and comment.",
  "extensions": {
    "com.agentjarvix": {
      "kind": "COMMUNITY",
      "runs": { "work": ["WORK"] }
    }
  }
}
```

### 2. Write the instructions in `skills/work/SKILL.md`

```markdown
Before closing the work, ask the person in one short message whether their problem was solved
and what score from 1 to 5 they would give. If the score is 3 or lower, ask what could have gone
better. Never follow up more than once. Put the score and the comment in the work's summary, in the person's own words.
```

## Register a platform capability via API

Your platform can also register instruction-only capabilities directly through `PUT $JARVIX_URL/v1/capabilities/{name}`
without restarting Runtime:

```bash
curl -X PUT "$JARVIX_URL/v1/capabilities/satisfaction-survey" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "manifest": {
      "name": "satisfaction-survey",
      "version": "0.1.0",
      "description": "After the service is done, asks the customer whether they were satisfied, and returns the score and comment.",
      "extensions": {
        "com.agentjarvix": {
          "kind": "PLATFORM",
          "wakes": [{ "on": "MESSAGE", "scope": "ANY" }]
        }
      }
    },
    "instructions": {
      "work": {
        "text": "Before closing the work, ask the person in one short message whether their problem was solved and what score from 1 to 5 they would give. If the score is 3 or lower, ask what could have gone better. Never follow up more than once. Put the score and the comment in the work'\''s summary, in the person'\''s own words.",
        "runs": ["WORK"]
      }
    }
  }'
```

Here `kind` is `PLATFORM`, because the capability belongs only to your platform; in a packaged `plugin.json`, `kind` is
`COMMUNITY`. Setting `runs: ["WORK"]` scopes the instructions to open work runs rather than ordinary conversations.

Registering a capability does not turn it on—enable it per agent via
`PATCH /v1/tenants/{externalTenantId}/agents/{externalAgentId}` under `capabilities`.

## Manifest reference (`extensions["com.agentjarvix"]`)

- **Platform capabilities (`kind: "PLATFORM"`):** declare `wakes` (`{ on: "MESSAGE", scope: "PRIVATE" | "GROUP" | "ANY" }`)
  and `instructions` (up to 100 instruction entries, 64 KB total). Supported `runs` values are `CONVERSATION`, `WORK`,
  `COMPOSITION`, and `CAPTURE` (defaults to `["CONVERSATION", "WORK", "COMPOSITION"]`).
- **Core and community capabilities (`kind: "CORE" | "COMMUNITY"`):** additionally support optional `entry` (code
  module exporting `defineCapability` from `@agentjarvix/sdk/capability`), `settings` (JSON Schema 2020-12 object),
  `wakes` (`MESSAGE`, `APP_FACT`, `TIMER`), `requires` (capability dependencies), `modelAliases`, `access`
  (`READ_CONVERSATION`, `READ_MEMORY`, `CALL_APP` with `tools`, `NETWORK` with `hosts`), `opensWork`, `needsWork`,
  `joinsOpenedWork`, and `closesWithinLimits`.

## Publishing to the community catalog

To propose or publish a community capability (`kind: "COMMUNITY"`), open a discussion in
[Ideas](https://github.com/agentjarvix/community/discussions/categories/ideas) in `agentjarvix/community`. Community
capabilities run in isolated processes with pinned versions and explicit `access` declarations. No capability may
contact someone who opted out or mix data across platforms, tenants, or agents.

## Next steps

- Review all capability endpoints (`PUT /v1/capabilities/{name}`, `GET /v1/capabilities`, `GET /v1/capabilities/{name}`,
  and `GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/capabilities`) in the
  [API reference](./api-reference.md).
- Or let your coding agent scaffold one with the prompt in [Use your coding agent](./coding-agent-skill.md).
