---
id: docs-home
title: Documentação do Jarvix
description: Conecte o Jarvix Runtime ao seu app por REST, webhooks, MCP ou A2A e estenda com capabilities e services.
kind: landing
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/pt/docs/
---

# Documentação do Jarvix

O Jarvix é um agent runtime para conversas com pessoas. Mande um objetivo, uma conversa ou um fato a partir do seu
app, e o Jarvix conversa com quem for preciso no WhatsApp, Telegram, Microsoft Teams, Slack ou Discord até resolver,
devolvendo o resultado estruturado e a evidência no seu webhook.

## Comece aqui

- [O que é o Jarvix](./what-is-jarvix.md) — o runtime, a família Jarvix e como o modelo funciona.
- [Guia rápido](./quickstart.md) — crie sua conta, configure o primeiro tenant, mande um objetivo e valide o webhook.
- [Use seu agente de código](./coding-agent-skill.md) — configuração em um prompt no Claude Code, Grok Build (Cursor), Codex e Lovable.
- [Canais](./channels.md) — conecte WhatsApp (oficial e Web), Telegram, Microsoft Teams, Slack e Discord.

## Integrar

- [Clientes (tenants)](./tenants.md) — isole clientes, horários de contato, personalidade, grupos e capabilities.
- [Pedidos e trabalho](./requests-and-work.md) — envie objetivos, conversas e fatos; mandato, aprovações e resultados.
- [Webhooks](./webhooks.md) — receba eventos assinados (`WORK_CLOSED`, `APPROVAL_REQUESTED`) via Standard Webhooks.
- [MCP](./mcp.md) — use o Jarvix por tenant via MCP e exponha as ferramentas MCP do seu app para o runtime.
- [A2A](./a2a.md) — consulte o Agent Card do tenant e delegue conversas com pessoas via JSON-RPC.

## Estender e referência

- [Capabilities](./capabilities-overview.md) · [Catálogo](./capabilities-catalog.md) · [Escrever uma capability](./write-a-capability.md)
- [Services](./services-overview.md) — cidades, prestadores, lembretes e finanças via MCP.
- [Referência da API](./api-reference.md) · [Referência de eventos](./events-reference.md)

## A família Jarvix

- **Jarvix (Jarvix Runtime)** — agent runtime de código fechado, oferecido como serviço hospedado (IA inclusa, pague
  pelo uso).
- **[Jarvix SDK](https://github.com/agentjarvix/jarvix-sdk)** (`@agentjarvix/sdk`) — contratos, schemas e utilitários de webhook e acesso em código aberto (Apache-2.0; `npm install @agentjarvix/sdk`).
- **[Jarvix Capabilities](https://github.com/agentjarvix/jarvix-capabilities)** — pacotes configuráveis em código
  aberto (Apache-2.0) do que o agente sabe fazer: lidar com pessoas, entender o dono e o negócio dele e agir no mundo
  real (no formato Agent Plugins).
- **[Jarvix Services](https://github.com/agentjarvix/jarvix-services)** — serviços MCP multi-tenant em código aberto (Apache-2.0) para cidades, prestadores, lembretes e finanças.
- **Jarvix Assistant** — o assistente pessoal no WhatsApp, construído com o Jarvix.

Dúvidas? Escreva para [contact@agentjarvix.com](mailto:contact@agentjarvix.com).
