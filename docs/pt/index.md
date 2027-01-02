---
id: docs-home
title: Documentação do Jarvix
description: Conecte o Jarvix Runtime à sua plataforma ou app por REST, webhooks, MCP ou A2A e estenda agentes com capabilities e services.
kind: landing
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/pt/docs/
---

# Documentação do Jarvix

O Jarvix é um runtime de agentes para conversas com pessoas. Envie um objetivo, uma conversa única, um fato ou uma
mensagem a partir da sua plataforma ou app conectado, e o agente do tenant conversa com quem for preciso no WhatsApp ou
na web até resolver o trabalho, devolvendo o resultado estruturado e a evidência no seu webhook.

## Comece por aqui

- [O que é o Jarvix](./what-is-jarvix.md) — plataformas, tenants, agentes e apps, o modelo de trabalho de dois estados e o que já vem no runtime.
- [Início rápido](./quickstart.md) — conecte uma chave de app do Console (ou crie tenants e agentes como plataforma registrada), envie um objetivo e valide o webhook.
- [Use seu agente de código](./coding-agent-skill.md) — configuração em um prompt no Claude Code, Grok Build (Cursor), Codex e Lovable.
- [Canais](./channels.md) — conecte o WhatsApp e incorpore conversas do Web Channel nas suas páginas.

## Integrar

- [Tenants, agentes e apps](./tenants.md) — isole clientes, gerencie um ou mais agentes por tenant, conecte apps com chaves próprias e registre fontes da Base de Conhecimento, Sites e Ajuda da Equipe.
- [Pedidos e trabalho](./requests-and-work.md) — envie objetivos, conversas, fatos e mensagens; mandatos, aprovações e resultados.
- [Webhooks](./webhooks.md) — receba eventos assinados `WORK_CLOSED` e `APPROVAL_REQUESTED` no padrão Standard Webhooks.
- [MCP](./mcp.md) — chame o Jarvix por agente via MCP e exponha as ferramentas MCP da sua plataforma com cabeçalhos verificados.
- [A2A](./a2a.md) — descubra o Agent Card de um agente e delegue conversas com pessoas via JSON-RPC.

## Estender e referência

- [Capabilities](./capabilities-overview.md) · [Catálogo](./capabilities-catalog.md) · [Escrever uma capability](./write-a-capability.md)
- [Services](./services-overview.md) — cidades, prestadores, lembretes, finanças, base de conhecimento e navegador web por MCP.
- [Referência da API](./api-reference.md) · [Referência de eventos](./events-reference.md)

## A família Jarvix

- **Jarvix (Jarvix Runtime)** — runtime de agentes de código fechado, oferecido como serviço hospedado (IA incluída, pague pelo uso).
- **[Jarvix SDK](https://github.com/agentjarvix/jarvix-sdk)** (`@agentjarvix/sdk`) — contratos, schemas Zod, cliente do Web Channel e utilitários de webhook/acesso em código aberto (Apache-2.0, `npm install @agentjarvix/sdk`).
- **[Jarvix Capabilities](https://github.com/agentjarvix/jarvix-capabilities)** — pacotes ativáveis em código aberto
  (Apache-2.0) com o que um agente sabe fazer: lidar com pessoas, entender o dono e o negócio dele e agir no mundo real
  (no formato Agent Plugins).
- **[Jarvix Services](https://github.com/agentjarvix/jarvix-services)** — serviços MCP multi-tenant em código aberto (Apache-2.0) para cidades, prestadores, lembretes, finanças, base de conhecimento e navegador web.
- **Jarvix Assistant** — o assistente pessoal no WhatsApp construído sobre o Jarvix.

Dúvidas? Escreva para [contact@agentjarvix.com](mailto:contact@agentjarvix.com).
