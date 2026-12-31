---
id: what-is-jarvix
title: O que é o Jarvix
description: Entenda o Jarvix Runtime, a família de produtos Jarvix, o modelo de dois estados e por que as regras ficam no seu app.
kind: guide
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/pt/docs/what-is-jarvix/
---

# O que é o Jarvix

O Jarvix é um agent runtime que conversa com pessoas em nome do seu aplicativo até resolver um trabalho. Seu app envia
um objetivo, uma conversa única ou um fato. O Jarvix conduz as conversas no WhatsApp, Telegram, Microsoft Teams, Slack
ou Discord, espera dias por resposta quando necessário, pede aprovação antes de fechar compromissos e devolve o
resultado estruturado e a evidência no seu webhook.

## Pedido, conversa, resultado

1. **Seu app manda um pedido** em `POST /v1/tenants/{externalTenantId}/requests` com `kind` igual a `OBJECTIVE`,
   `CONVERSATION`, `FACT` ou `MESSAGE`. O Jarvix responde `{ work: [...], next: null }` (por exemplo `work[0].workId`
   com `status: "OPEN"`, ou `work: []` em um `FACT` ou `MESSAGE`).
2. **O Jarvix conversa** no privado ou em grupos, em qualquer canal. Ele fala com várias pessoas em paralelo para o
   mesmo objetivo, faz follow-up, negocia dentro do limite declarado e emite `APPROVAL_REQUESTED` quando precisa de OK.
3. **O Jarvix encerra o trabalho** e entrega `WORK_CLOSED` no seu webhook com `outcome.result` (`RESOLVED`, `FAILED` ou
   `CANCELLED`), `outcome.evidence` e `outcome.data` no formato do seu `resultSchema`.

Um trabalho tem apenas dois estados: `OPEN` e `CLOSED`.

## O que está sempre ligado

Alguns comportamentos fazem parte do núcleo do runtime e não são capabilities para instalar:

- Conversar no privado com as pessoas indicadas pelo app e falar com várias pessoas ao mesmo tempo por um objetivo
  (até `maximumActiveContacts`, padrão `3`).
- Perguntar ao seu app quando falta uma regra de negócio e pedir OK antes de executar ações restritas.
- Memória por pessoa, que atualiza o que muda e apaga quando a pessoa pede.
- Trabalho durável, que sobrevive a reinícios e espera dias por uma resposta.
- Configurações do tenant para participação em grupos (`groupsEnabled`), aprovações (`approvalEnabled`) e resposta a
  quem escreve fora de um trabalho aberto (`answersStrangers`).

## Regras de negócio ficam no seu app

Quem decide, quem é chamado em seguida, depois de quanto tempo e quais ações exigem OK pertencem ao seu aplicativo,
nunca ao runtime. Você define essas regras nas configurações do tenant, em cada pedido ou em uma capability de
aplicação feita só de instruções. Quando falta uma regra, o Jarvix pergunta ao app via `QUESTION_ASKED` em vez de
inventar uma.

## A família Jarvix

| Componente | Papel | Licença e disponibilidade |
| --- | --- | --- |
| **Jarvix (Jarvix Runtime)** | O agent runtime (`jarvix-runtime`, `@agentjarvix/runtime`). | Código fechado. Serviço hospedado (IA inclusa, pague pelo uso). |
| **[Jarvix SDK](https://github.com/agentjarvix/jarvix-sdk)** | Contratos compartilhados, schemas Zod, verificação de webhook e helpers de acesso (`@agentjarvix/sdk`). | Código aberto (Apache-2.0; `npm install @agentjarvix/sdk`), aberto a pull requests. |
| **[Jarvix Capabilities](https://github.com/agentjarvix/jarvix-capabilities)** | O que o agente sabe fazer: lidar com pessoas, entender o dono e o negócio dele e agir no mundo real (formato Agent Plugins). | Código aberto (Apache-2.0), aberto a pull requests. |
| **[Jarvix Services](https://github.com/agentjarvix/jarvix-services)** | Serviços MCP multi-tenant para cidades, prestadores, lembretes e finanças. | Código aberto (Apache-2.0), aberto a pull requests. |
| **Jarvix Console** | Painel web para clientes do serviço hospedado criarem, configurarem e gerenciarem agentes. | Serviço hospedado. |
| **Jarvix Assistant** | Assistente pessoal no WhatsApp construído sobre o Jarvix Runtime. | Produto. |

## Painel hospedado (Console), planos e modelos

- **Plano gratuito:** Toda conta no Console hospedado começa no plano gratuito com **US$ 5 de uso uma vez por conta**,
  **1 agente conectado** e até **5 convites em 24 horas**. Um agente cujo número nunca foi conectado não consome a vaga
  de 1 agente; um agente que já teve número conectado conta mesmo depois de apagado.
- **Controle ligar/desligar em toda página do agente:** O estado ativo do agente fica sempre visível no canto superior
  direito de todas as páginas do agente no Console, onde o dono liga ou desliga na hora sem perder configurações nem
  histórico. Em um agente que nunca foi aberto, ligar leva direto ao que ainda falta configurar.
- **Modelos padrão:** O Jarvix mantém uma única lista padrão de modelos (com reservas) compartilhada no serviço
  hospedado. O Console e todos os agentes criados nele seguem esse padrão automaticamente—não há escolha de modelo para
  gerenciar, e alterações no padrão valem na próxima execução. Aplicações com configuração própria ainda podem definir
  seus modelos por alias, recorrendo à aplicação criadora e depois ao padrão compartilhado.

## Padrões abertos

O Jarvix usa protocolos abertos de integração para não prender sua arquitetura a um único framework:

- **REST + Standard Webhooks** para pedidos do backend e entrega assinada de eventos.
- **MCP** (Model Context Protocol) para chamar o Jarvix por tenant como servidor MCP e deixar o Jarvix usar as ferramentas do seu app ou os Jarvix Services.
- **A2A** (Agent-to-Agent) com descoberta de Agent Card e delegação de tarefas via JSON-RPC por tenant.
- **Chave da aplicação e OAuth 2.0** — use a chave da aplicação diretamente em servidores e ferramentas, ou troque-a por tokens Bearer JWT de curta duração (10 minutos).
- **Agent Plugins** (`plugin.json` + `skills/`) para capabilities.

## Próximos passos

- Siga o [Guia rápido](./quickstart.md) para criar sua conta e percorrer sua primeira integração.
- Ou vá direto para [Use seu agente de código](./coding-agent-skill.md) para plugar o Jarvix no seu app com um prompt.
