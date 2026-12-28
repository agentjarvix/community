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
- **Transporte:** JSON-RPC em `POST https://api.agentjarvix.com/v1/tenants/{externalTenantId}/a2a` (todo `POST` precisa
  enviar `A2A-Version: 1.0`; sem ele, a chamada conta como versão `0.3` e é recusada como versão não suportada)
- **Autenticação:** `Authorization: Bearer $JARVIX_TOKEN`—use a chave da sua aplicação diretamente em servidores e
  ferramentas (nunca no código de uma página; uma chave revogada para de funcionar em até 10 minutos), ou troque-a por
  um token Bearer JWT OAuth de curta duração (10 minutos).
- **Skill:** uma skill, `work` ("Work with people")
- **Entrada:** `application/json`
- **Saída:** `application/json` e `text/plain`
- **Recursos:** sem streaming (`streaming: false`), sem notificações push (`pushNotifications: false`) e sem Agent Card
  estendido (`extendedAgentCard: false`)

## Como tarefas correspondem a trabalho

- **Parte de dados JSON estruturada:** Toda chamada `SendMessage` precisa enviar uma única parte de dados
  `application/json`. Mensagens em texto simples são recusadas. Sem `taskId`, envie um `Request` compatível com
  `@agentjarvix/sdk/contract` para abrir um trabalho (um `FACT` ou `MESSAGE` que não abre trabalho devolve uma mensagem sem tarefa).
  Com um `taskId` existente, envie os campos equivalentes da API para aquele trabalho: responder uma pergunta
  (`questionId`), confirmar um objetivo (`confirmed`), nomear quem aprova (`approvalId`) ou alterar o pedido.
- **Resposta imediata, atualizações assíncronas via webhook:** O Jarvix não faz streaming nem envia push notifications
  A2A. Toda chamada JSON-RPC responde imediatamente, enquanto o andamento e `WORK_CLOSED` chegam no
  [webhook](./webhooks.md) da sua aplicação.
- **Listar e consultar tarefas:** `ListTasks` retorna **apenas trabalhos em andamento** (tarefas abertas). Para ler uma
  tarefa encerrada, chame `GetTask` com o ID da tarefa (`workId`). `CancelTask` cancela um trabalho aberto originado por
  pedido.
- **Tratamento de erros:** Uma recusa de domínio vem como erro JSON-RPC cujo `message` contém o JSON de recusa da API
  REST como string: faça o parse e verifique o campo `error`.

## Quando usar A2A, REST ou MCP

| Protocolo | Melhor uso |
| --- | --- |
| **REST + webhooks** | Backends enviando pedidos estruturados, gerenciando tenants/pessoas/grupos/arquivos e tratando `WORK_CLOSED` de forma assíncrona. |
| **MCP** | Um agente chamando diretamente as dez ferramentas de trabalho do Jarvix e expondo as ferramentas MCP do seu app ao Jarvix. |
| **A2A** | Delegação agente-para-agente quando seu orquestrador repassa conversas com pessoas ao Jarvix via JSON-RPC. |

Todo trabalho aberto por A2A, MCP ou REST permanece visível em `GET /v1/tenants/{externalTenantId}/work` e emite os
mesmos [eventos de webhook](./events-reference.md).

## Próximos passos

- Veja [MCP](./mcp.md) para integração como ferramenta.
- Consulte todas as rotas REST, MCP e A2A na [Referência da API](./api-reference.md).
