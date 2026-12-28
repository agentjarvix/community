---
id: docs-home
title: Documentación de Jarvix
description: Conecta Jarvix Runtime a tu app por REST, webhooks, MCP o A2A y extiéndelo con capabilities y services.
kind: landing
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/es/docs/
---

# Documentación de Jarvix

Jarvix es un agent runtime para conversaciones con personas. Manda un objetivo, una conversación o un hecho desde tu
aplicación, y Jarvix conversa con quien haga falta en WhatsApp, Telegram, Microsoft Teams, Slack o Discord hasta
resolverlo, devolviendo el resultado estructurado y la evidencia a tu webhook.

## Empieza aquí

- [Qué es Jarvix](./what-is-jarvix.md) — el runtime, la familia Jarvix y cómo funciona el modelo.
- [Guía rápida](./quickstart.md) — crea tu cuenta, configura tu primer tenant, manda un objetivo y verifica el webhook.
- [Usa tu agente de código](./coding-agent-skill.md) — configuración en un prompt para Claude Code, Grok Build (Cursor), Codex y Lovable.
- [Canales](./channels.md) — conecta WhatsApp (oficial y Web), Telegram, Microsoft Teams, Slack y Discord.

## Integrar

- [Clientes (tenants)](./tenants.md) — aísla clientes, horarios de contacto, personalidad, grupos y capabilities.
- [Pedidos y trabajo](./requests-and-work.md) — manda objetivos, conversaciones y hechos; mandato, aprobaciones y resultados.
- [Webhooks](./webhooks.md) — recibe eventos firmados (`WORK_CLOSED`, `APPROVAL_REQUESTED`) con Standard Webhooks.
- [MCP](./mcp.md) — usa Jarvix por tenant vía MCP y expone las herramientas MCP de tu app al runtime.
- [A2A](./a2a.md) — consulta el Agent Card de un tenant y delega conversaciones con personas por JSON-RPC.

## Extender y referencia

- [Capabilities](./capabilities-overview.md) · [Catálogo](./capabilities-catalog.md) · [Escribir una capability](./write-a-capability.md)
- [Services](./services-overview.md) — ciudades, proveedores, recordatorios y finanzas vía MCP.
- [Referencia de la API](./api-reference.md) · [Referencia de eventos](./events-reference.md)

## La familia Jarvix

- **Jarvix (Jarvix Runtime)** — agent runtime de código cerrado, ofrecido como servicio alojado (IA incluida, pago por
  uso).
- **[Jarvix SDK](https://github.com/agentjarvix/jarvix-sdk)** (`@agentjarvix/sdk`) — contratos, esquemas y utilidades de webhook y acceso en código abierto (Apache-2.0; `npm install @agentjarvix/sdk`).
- **[Jarvix Capabilities](https://github.com/agentjarvix/jarvix-capabilities)** — paquetes configurables en código
  abierto (Apache-2.0) de lo que el agente sabe hacer: trabajar con personas, entender al dueño y su negocio y actuar
  en el mundo real (en formato Agent Plugins).
- **[Jarvix Services](https://github.com/agentjarvix/jarvix-services)** — servicios MCP multi-tenant en código abierto
  (Apache-2.0) para ciudades, proveedores, recordatorios y finanzas.
- **Jarvix Assistant** — el asistente personal en WhatsApp, construido con Jarvix.

¿Preguntas? Escribe a [contact@agentjarvix.com](mailto:contact@agentjarvix.com).
