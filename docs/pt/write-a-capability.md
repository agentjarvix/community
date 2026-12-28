---
id: write-a-capability
title: Escrever uma capability
description: Crie e registre uma capability no formato Agent Plugins com plugin.json, skills/work/SKILL.md e a API de capabilities.
kind: tutorial
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/pt/docs/write-a-capability/
---

# Escrever uma capability

Se você sabe escrever boas instruções para alguém da sua equipe, você sabe escrever uma capability do Jarvix. Elas
seguem o formato aberto **Agent Plugins** (`plugin.json` mais `skills/{name}/SKILL.md`), com os metadados do Jarvix em
`extensions["com.agentjarvix"]`.

## Dois arquivos para uma capability da comunidade

Capabilities da comunidade usam esta estrutura de dois arquivos no formato Agent Plugins:

```text
pesquisa-de-satisfacao/
├── plugin.json
└── skills/
    └── work/
        └── SKILL.md
```

### 1. Descreva a capability em `plugin.json`

```json
{
  "name": "pesquisa-de-satisfacao",
  "version": "0.1.0",
  "description": "Pergunta ao cliente, depois do atendimento, se ficou satisfeito, e devolve a nota e o comentário.",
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
Antes de encerrar o trabalho, pergunte à pessoa, em uma mensagem curta, se o problema foi resolvido
e que nota de 1 a 5 ela daria. Se a nota for 3 ou menos, pergunte o que poderia ter sido melhor.
Nunca insista mais de uma vez. Ponha a nota e o comentário no resumo do trabalho, com as palavras da pessoa.
```

## Registrar uma capability da aplicação via API

Sua aplicação também pode registrar capabilities só de instruções diretamente em
`PUT https://api.agentjarvix.com/v1/capabilities/{name}`, sem reiniciar o Runtime:

```bash
curl -X PUT https://api.agentjarvix.com/v1/capabilities/pesquisa-de-satisfacao \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "manifest": {
      "name": "pesquisa-de-satisfacao",
      "version": "0.1.0",
      "description": "Pergunta ao cliente, depois do atendimento, se ficou satisfeito, e devolve a nota e o comentário.",
      "extensions": {
        "com.agentjarvix": {
          "kind": "APPLICATION",
          "wakes": [{ "on": "MESSAGE", "scope": "ANY" }]
        }
      }
    },
    "instructions": {
      "work": {
        "text": "Antes de encerrar o trabalho, pergunte à pessoa, em uma mensagem curta, se o problema foi resolvido e que nota de 1 a 5 ela daria. Se a nota for 3 ou menos, pergunte o que poderia ter sido melhor. Nunca insista mais de uma vez. Ponha a nota e o comentário no resumo do trabalho, com as palavras da pessoa.",
        "runs": ["WORK"]
      }
    }
  }'
```

Aqui o `kind` é `APPLICATION`, porque a capability é só do seu app; em um `plugin.json` empacotado ele é `COMMUNITY`.
O `runs: ["WORK"]` faz o texto valer apenas durante um trabalho, e não em conversas comuns.

Registrar não liga a capability: cada tenant liga as que quiser via `PATCH /v1/tenants/{externalTenantId}`.

## Referência do manifesto (`extensions["com.agentjarvix"]`)

- **Capabilities de aplicação (`kind: "APPLICATION"`):** declaram `wakes` (`{ on: "MESSAGE", scope: "PRIVATE" | "GROUP" | "ANY" }`)
  e `instructions` (até 100 arquivos de instrução, somando no máximo 64 KB). Os valores válidos de `runs` são
  `CONVERSATION`, `WORK`, `COMPOSITION` e `CAPTURE` (padrão `["CONVERSATION", "WORK", "COMPOSITION"]`).
- **Capabilities de núcleo e comunidade (`kind: "CORE" | "COMMUNITY"`):** também suportam `entry` (módulo de código),
  `settings` (JSON Schema), `wakes` (`MESSAGE`, `APPLICATION_FACT`, `TIMER`), `requires` (dependências),
  `modelAliases`, `access` (`READ_CONVERSATION`, `READ_MEMORY`, `CALL_APPLICATION`, `NETWORK`), `opensWork`,
  `joinsOpenedWork` e `closesWithinLimits`.

## Publicar no catálogo da comunidade

Para propor ou publicar uma capability da comunidade (`kind: "COMMUNITY"`), abra uma discussão em
[Ideas](https://github.com/agentjarvix/community/discussions/categories/ideas) no repositório `agentjarvix/community`.
Capabilities da comunidade rodam em processos isolados com versão fixa e acessos declarados em `access`. Nenhuma
capability pode contatar quem pediu para não ser contatado nem misturar dados de tenants diferentes.

## Próximos passos

- Veja todos os endpoints de capabilities (`PUT /v1/capabilities/{name}`, `GET /v1/capabilities`,
  `GET /v1/capabilities/{name}`) na [Referência da API](./api-reference.md).
- Ou peça ao seu agente de código para gerar uma usando o prompt em [Use seu agente de código](./coding-agent-skill.md).
