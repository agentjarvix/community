---
id: a2a
title: A2A
description: Descubra o Agent Card de um agente e delegue conversas com pessoas ao Jarvix a partir de outro agente de IA via JSON-RPC.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/pt/docs/a2a/
---

# A2A

Se você já tem um agente de IA, o protocolo aberto **Agent-to-Agent (A2A)** permite manter seu orquestrador e delegar
conversas com pessoas ao Jarvix. Cada agente de um tenant expõe um Agent Card A2A e um endpoint JSON-RPC em que cada
tarefa corresponde diretamente a um trabalho do Jarvix.

## Descobrir o Agent Card de um agente

Cada agente expõe seu próprio Agent Card A2A em:

```bash
curl "$JARVIX_URL/v1/tenants/northside-fitness/agents/front-desk/a2a/.well-known/agent-card.json" \
  -H "Authorization: Bearer $JARVIX_TOKEN"
```

O card anuncia:

- **Nome:** `Jarvix Runtime`
- **Transporte:** JSON-RPC em `POST $JARVIX_URL/v1/tenants/{externalTenantId}/agents/{externalAgentId}/a2a` (todo `POST`
  precisa incluir `A2A-Version: 1.0`; sem esse cabeçalho, a chamada é lida como versão `0.3` e recusada como versão não
  suportada)
- **Autenticação:** `Authorization: Bearer $JARVIX_TOKEN`—use a chave de um app conectado diretamente em servidores e
  ferramentas (nunca em código de página ou navegador; uma chave revogada para na hora) ou um JWT Bearer OAuth de 10
  minutos.
- **Skill:** uma única skill, `work` ("Work with people")
- **Modo de entrada:** `application/json`
- **Modos de saída:** `application/json` e `text/plain`
- **Capacidades do protocolo:** sem streaming (`streaming: false`), sem push notifications (`pushNotifications: false`)
  e sem Agent Card estendido (`extendedAgentCard: false`)

## Como tarefas mapeiam para trabalhos

- **Parte de dados JSON estruturada:** Toda chamada `SendMessage` precisa trazer uma única parte de dados
  `application/json`. Mensagens em texto puro são recusadas. Como a URL já informa `{externalTenantId}` e
  `{externalAgentId}`, você pode omiti-los ou repetir os mesmos valores do caminho. Sem `taskId`, envie um `Request` de
  `@agentjarvix/sdk/contract` para iniciar o trabalho (um `FACT` ou `MESSAGE` que não abre trabalho devolve uma mensagem
  sem tarefa). Com um `taskId` existente, envie os campos equivalentes da API para aquele trabalho: responder pergunta
  (`questionId`), confirmar objetivo (`confirmed`), indicar aprovador (`approvalId`) ou alterar o pedido.
- **Resposta imediata, evolução assíncrona via webhook:** O Jarvix não faz streaming nem envia push notifications A2A.
  Toda chamada JSON-RPC responde na hora, enquanto o andamento e o `WORK_CLOSED` chegam no [webhook](./webhooks.md) da
  plataforma ou do app.
- **Listar e ler tarefas:** `ListTasks` retorna **apenas trabalhos em andamento** (tarefas abertas). Para ler uma tarefa
  encerrada, chame `GetTask` pelo ID (`workId`). `CancelTask` cancela um trabalho aberto originado por pedido.
- **Tratamento de erros:** Uma recusa de negócio vem como erro JSON-RPC cujo `message` traz o JSON de recusa da API REST
  serializado: faça o parse e verifique o campo `error`.

## Quando usar A2A, REST ou MCP

| Protocolo | Melhor uso |
| --- | --- |
| **REST + webhooks** | Backends que enviam pedidos estruturados, gerenciam tenants/apps/agentes/pessoas/grupos/arquivos e processam `WORK_CLOSED` de forma assíncrona. |
| **MCP** | Um cliente de IA chamando diretamente as dez ferramentas de trabalho de um agente e expondo ferramentas MCP da plataforma ao Jarvix. |
| **A2A** | Delegação entre agentes em que seu orquestrador repassa conversas humanas a um agente Jarvix por JSON-RPC. |

Todo trabalho aberto por A2A, MCP ou REST fica visível em
`GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/work` e emite os mesmos
[eventos de webhook](./events-reference.md).

## Próximos passos

- Veja [MCP](./mcp.md) para integração no nível de ferramentas.
- Consulte todas as rotas HTTP, MCP e A2A na [Referência da API](./api-reference.md).
