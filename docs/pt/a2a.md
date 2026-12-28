---
id: a2a
title: A2A
description: Consulte o Agent Card de um tenant e delegue conversas com pessoas ao Jarvix a partir de um agente de IA existente via A2A.
kind: guide
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/pt/docs/a2a/
---

# A2A

Se você já tem um agente de IA, o protocolo aberto **Agent-to-Agent (A2A)** permite mantê-lo e delegar ao Jarvix as
conversas com pessoas. Cada tenant expõe um Agent Card A2A e um endpoint JSON-RPC de tarefas onde cada tarefa
corresponde diretamente a um trabalho do Jarvix.

## Consultar o Agent Card do tenant

Cada tenant expõe seu próprio Agent Card A2A em:

```bash
curl https://api.agentjarvix.com/v1/tenants/academia-movimento/a2a/.well-known/agent-card.json \
  -H "Authorization: Bearer $JARVIX_TOKEN"
```

O cartão declara:

- **Nome:** `Jarvix Runtime`
- **Transporte:** JSON-RPC em `https://api.agentjarvix.com/v1/tenants/{externalTenantId}/a2a`
- **Autenticação:** `Authorization: Bearer $JARVIX_TOKEN`—use a chave da sua aplicação diretamente em servidores e
  ferramentas (nunca no código de uma página; uma chave revogada para de funcionar em até 10 minutos), ou troque-a por
  um token Bearer JWT OAuth de curta duração (10 minutos).
- **Skill:** `work` (entrada `application/json`; saída `application/json` e `text/plain`)

## Quando usar A2A, REST ou MCP

| Protocolo | Melhor uso |
| --- | --- |
| **REST + webhooks** | Backends enviando pedidos estruturados e tratando `WORK_CLOSED` de forma assíncrona. |
| **MCP** | Chamar o Jarvix como servidor MCP por tenant e deixar o Runtime usar as ferramentas do seu app ou os Jarvix Services. |
| **A2A** | Delegação agente-para-agente quando seu orquestrador repassa conversas com pessoas ao Jarvix via JSON-RPC. |

Todo trabalho aberto por A2A, MCP ou REST permanece visível em `GET /v1/tenants/{externalTenantId}/work` e emite os
mesmos [eventos de webhook](./events-reference.md).

## Próximos passos

- Veja [MCP](./mcp.md) para integração como ferramenta.
- Consulte todas as rotas REST, MCP e A2A na [Referência da API](./api-reference.md).
