---
id: docs-home
title: Documentación de Jarvix
description: Conecta Jarvix Runtime a tu plataforma o app por REST, webhooks, MCP o A2A y amplía agentes con capabilities y services.
kind: landing
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/es/docs/
---

# Documentación de Jarvix

Jarvix es un runtime de agentes para conversaciones con personas. Envía un objetivo, una conversación única, un hecho o
un mensaje desde tu plataforma o app conectada, y el agente del tenant habla con quien haga falta en WhatsApp o en la
web hasta resolver el trabajo, devolviendo el resultado estructurado y la evidencia a tu webhook.

## Empieza aquí

- [Qué es Jarvix](./what-is-jarvix.md) — plataformas, tenants, agentes y apps, el modelo de trabajo de dos estados y qué incluye el runtime de fábrica.
- [Inicio rápido](./quickstart.md) — conecta una clave de app del Console (o crea tenants y agentes como plataforma registrada), envía un objetivo y verifica el webhook.
- [Usa tu agente de código](./coding-agent-skill.md) — configuración en un prompt para Claude Code, Grok Build (Cursor), Codex y Lovable.
- [Canales](./channels.md) — conecta WhatsApp e integra conversaciones del Web Channel en tus propias páginas.

## Integrar

- [Tenants, agentes y apps](./tenants.md) — aísla clientes, administra uno o más agentes por tenant, conecta apps con claves propias y registra fuentes de la Base de Conocimiento, Sitios y Ayuda del Equipo.
- [Pedidos y trabajo](./requests-and-work.md) — envía objetivos, conversaciones, hechos y mensajes; mandatos, aprobaciones y resultados.
- [Webhooks](./webhooks.md) — recibe eventos firmados `WORK_CLOSED` y `APPROVAL_REQUESTED` con Standard Webhooks.
- [MCP](./mcp.md) — llama a Jarvix por agente mediante MCP y expón las herramientas MCP de tu plataforma con cabeceras verificadas.
- [A2A](./a2a.md) — descubre el Agent Card de un agente y delega conversaciones con personas por JSON-RPC.

## Extender y referencia

- [Capabilities](./capabilities-overview.md) · [Catálogo](./capabilities-catalog.md) · [Escribir una capability](./write-a-capability.md)
- [Services](./services-overview.md) — ciudades, proveedores, recordatorios, finanzas, base de conocimiento y navegador web por MCP.
- [Referencia de API](./api-reference.md) · [Referencia de eventos](./events-reference.md)

## La familia Jarvix

- **Jarvix (Jarvix Runtime)** — runtime de agentes de código cerrado, ofrecido como servicio alojado (IA incluida, pago por uso).
- **[Jarvix SDK](https://github.com/agentjarvix/jarvix-sdk)** (`@agentjarvix/sdk`) — contratos, esquemas Zod, cliente de Web Channel y utilidades de webhook/acceso en código abierto (Apache-2.0, `npm install @agentjarvix/sdk`).
- **[Jarvix Capabilities](https://github.com/agentjarvix/jarvix-capabilities)** — paquetes activables de código abierto
  (Apache-2.0) con lo que un agente sabe hacer: trabajar con personas, entender al dueño y su negocio y actuar en el
  mundo real (formato Agent Plugins).
- **[Jarvix Services](https://github.com/agentjarvix/jarvix-services)** — servicios MCP multi-tenant de código abierto (Apache-2.0) para ciudades, proveedores, recordatorios, finanzas, base de conocimiento y navegador web.
- **Jarvix Assistant** — el asistente personal en WhatsApp construido sobre Jarvix.

¿Preguntas? Escribe a [contact@agentjarvix.com](mailto:contact@agentjarvix.com).
