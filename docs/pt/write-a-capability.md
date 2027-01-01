---
id: write-a-capability
title: Escrever uma capability
description: Crie e registre uma capability Agent Plugins com plugin.json, skills/work/SKILL.md e a API de Capabilities.
kind: tutorial
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/pt/docs/write-a-capability/
---

# Escrever uma capability

Se você sabe escrever instruções claras para alguém da equipe, sabe escrever uma capability do Jarvix. As capabilities
seguem o formato aberto **Agent Plugins** (`plugin.json` mais `skills/{name}/SKILL.md`), com os metadados do Jarvix em
`extensions["com.agentjarvix"]`.

## Dois arquivos para uma capability comunitária

Capabilities comunitárias usam esta estrutura de dois arquivos do Agent Plugins:

```text
satisfaction-survey/
├── plugin.json
└── skills/
    └── work/
        └── SKILL.md
```

### 1. Descreva a capability em `plugin.json`

```json
{
  "name": "satisfaction-survey",
  "version": "0.1.0",
  "description": "Depois que o serviço termina, pergunta se a pessoa ficou satisfeita e devolve a nota e o comentário.",
  "extensions": {
    "com.agentjarvix": {
      "kind": "COMMUNITY",
      "runs": { "work": ["WORK"] }
    }
  }
}
```

### 2. Escreva as instruções em `skills/work/SKILL.md`

```markdown
Antes de encerrar o trabalho, pergunte em uma mensagem curta se o problema foi resolvido e que nota
de 1 a 5 a pessoa daria. Se a nota for 3 ou menos, pergunte o que poderia ter sido melhor. Nunca
insista mais de uma vez. Coloque a nota e o comentário no resumo do trabalho, nas palavras da pessoa.
```

## Registrar uma capability de plataforma via API

Sua plataforma também pode registrar capabilities feitas apenas de instruções diretamente em
`PUT $JARVIX_URL/v1/capabilities/{name}`, sem reiniciar o Runtime:

```bash
curl -X PUT "$JARVIX_URL/v1/capabilities/satisfaction-survey" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "manifest": {
      "name": "satisfaction-survey",
      "version": "0.1.0",
      "description": "Depois que o serviço termina, pergunta se a pessoa ficou satisfeita e devolve a nota e o comentário.",
      "extensions": {
        "com.agentjarvix": {
          "kind": "PLATFORM",
          "wakes": [{ "on": "MESSAGE", "scope": "ANY" }]
        }
      }
    },
    "instructions": {
      "work": {
        "text": "Antes de encerrar o trabalho, pergunte em uma mensagem curta se o problema foi resolvido e que nota de 1 a 5 a pessoa daria. Se a nota for 3 ou menos, pergunte o que poderia ter sido melhor. Nunca insista mais de uma vez. Coloque a nota e o comentário no resumo do trabalho, nas palavras da pessoa.",
        "runs": ["WORK"]
      }
    }
  }'
```

Aqui `kind` é `PLATFORM`, pois a capability pertence apenas à sua plataforma; em um `plugin.json` empacotado, `kind` é
`COMMUNITY`. Definir `runs: ["WORK"]` entrega as instruções apenas às execuções de trabalho aberto, e não às conversas
comuns.

Registrar uma capability não a ativa sozinha—ligue-a por agente via
`PATCH /v1/tenants/{externalTenantId}/agents/{externalAgentId}` em `capabilities`.

## Referência do manifesto (`extensions["com.agentjarvix"]`)

- **Capabilities de plataforma (`kind: "PLATFORM"`):** declaram `wakes`
  (`{ on: "MESSAGE", scope: "PRIVATE" | "GROUP" | "ANY" }`) e `instructions` (até 100 instruções, 64 KB no total). Os
  valores aceitos em `runs` são `CONVERSATION`, `WORK`, `COMPOSITION` e `CAPTURE` (padrão
  `["CONVERSATION", "WORK", "COMPOSITION"]`).
- **Capabilities do núcleo e da comunidade (`kind: "CORE" | "COMMUNITY"`):** aceitam ainda `entry` opcional (módulo de
  código exportando `defineCapability` de `@agentjarvix/sdk/capability`), `settings` (JSON Schema 2020-12 do tipo
  `object`), `wakes` (`MESSAGE`, `APP_FACT`, `TIMER`), `requires` (dependências), `modelAliases`, `access`
  (`READ_CONVERSATION`, `READ_MEMORY`, `CALL_APP` com `tools`, `NETWORK` com `hosts`), `opensWork`, `needsWork`,
  `joinsOpenedWork` e `closesWithinLimits`.

## Publicar no catálogo da comunidade

Para propor ou publicar uma capability comunitária (`kind: "COMMUNITY"`), abra uma discussão em
[Ideas](https://github.com/agentjarvix/community/discussions/categories/ideas) em `agentjarvix/community`. Capabilities
comunitárias rodam em processos isolados com versões fixadas e declarações explícitas de `access`. Nenhuma capability
pode contatar quem pediu para não receber mensagens nem misturar dados entre plataformas, tenants ou agentes.

## Próximos passos

- Confira todas as rotas de capabilities (`PUT /v1/capabilities/{name}`, `GET /v1/capabilities`,
  `GET /v1/capabilities/{name}` e `GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/capabilities`) na
  [Referência da API](./api-reference.md).
- Ou peça ao seu agente de código para gerar o esqueleto usando o prompt de
  [Use seu agente de código](./coding-agent-skill.md).
