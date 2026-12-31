---
id: what-is-jarvix
title: Qué es Jarvix
description: Entiende Jarvix Runtime, la familia de productos Jarvix, el modelo de dos estados y por qué las reglas viven en tu app.
kind: guide
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/es/docs/what-is-jarvix/
---

# Qué es Jarvix

Jarvix es un agent runtime que conversa con personas en nombre de tu aplicación hasta resolver un trabajo. Tu app manda
un objetivo, una conversación única o un hecho. Jarvix lleva la conversación en WhatsApp, Telegram, Microsoft Teams,
Slack o Discord, espera días una respuesta cuando hace falta, pide visto bueno antes de cerrar compromisos y devuelve el
resultado estructurado y la evidencia a tu webhook.

## Pedido, conversación, resultado

1. **Tu app manda un pedido** a `POST /v1/tenants/{externalTenantId}/requests` con `kind` en `OBJECTIVE`,
   `CONVERSATION`, `FACT` o `MESSAGE`. Jarvix responde `{ work: [...], next: null }` (por ejemplo `work[0].workId` con
   `status: "OPEN"`, o `work: []` para un `FACT` o `MESSAGE`).
2. **Jarvix conversa** en privado o en grupos, en cualquier canal. Puede hablar con varias personas en paralelo por un
   mismo objetivo, hacer seguimiento, negociar dentro de los límites declarados y emitir `APPROVAL_REQUESTED` cuando
   necesita un visto bueno.
3. **Jarvix cierra el trabajo** y entrega `WORK_CLOSED` en tu webhook con `outcome.result` (`RESOLVED`, `FAILED` o
   `CANCELLED`), `outcome.evidence` y `outcome.data` con la forma de tu `resultSchema`.

Un trabajo tiene solo dos estados: `OPEN` y `CLOSED`.

## Lo que siempre está activo

Algunos comportamientos forman parte del núcleo del runtime y no son capabilities que se instalen:

- Conversar en privado con las personas que indica tu app y hablar con varias personas a la vez por un objetivo (hasta
  `maximumActiveContacts`, valor por defecto `3`).
- Preguntar a tu aplicación cuando falta una regla de negocio y pedir aprobación antes de ejecutar acciones restringidas.
- Memoria por persona que actualiza lo que cambia y borra cuando la persona lo pide.
- Trabajo durable que sobrevive a reinicios y espera días una respuesta.
- Ajustes por tenant para participación en grupos (`groupsEnabled`), aprobaciones (`approvalEnabled`) y respuesta a
  quien escribe fuera de un trabajo abierto (`answersStrangers`).

## Las reglas de negocio viven en tu app

Quién decide, a quién se llama después, tras cuánto tiempo y qué acciones necesitan visto bueno pertenecen a tu
aplicación, nunca al runtime. Expresas esas reglas en la configuración del tenant, en cada pedido o en una capability
de aplicación hecha solo de instrucciones. Si falta una regla, Jarvix le pregunta a tu app con `QUESTION_ASKED` en lugar
de inventarla.

## La familia Jarvix

| Componente | Rol | Licencia y disponibilidad |
| --- | --- | --- |
| **Jarvix (Jarvix Runtime)** | El agent runtime (`jarvix-runtime`, `@agentjarvix/runtime`). | Código cerrado. Servicio alojado (IA incluida, pago por uso). |
| **[Jarvix SDK](https://github.com/agentjarvix/jarvix-sdk)** | Contratos compartidos, esquemas Zod, verificación de webhook y utilidades de acceso (`@agentjarvix/sdk`). | Código abierto (Apache-2.0; `npm install @agentjarvix/sdk`), abierto a pull requests. |
| **[Jarvix Capabilities](https://github.com/agentjarvix/jarvix-capabilities)** | Lo que el agente sabe hacer: trabajar con personas, entender al dueño y su negocio y actuar en el mundo real (formato Agent Plugins). | Código abierto (Apache-2.0), abierto a pull requests. |
| **[Jarvix Services](https://github.com/agentjarvix/jarvix-services)** | Servicios MCP multi-tenant para ciudades, proveedores, recordatorios y finanzas. | Código abierto (Apache-2.0), abierto a pull requests. |
| **Jarvix Console** | Panel web para que clientes del servicio alojado creen, configuren y gestionen agentes. | Servicio alojado. |
| **Jarvix Assistant** | Asistente personal en WhatsApp construido sobre Jarvix Runtime. | Producto. |

## Console alojado, planes y modelos

- **Plan gratuito:** Cada cuenta en el Console alojado empieza en el plan gratuito con **US$5 de uso una vez por
  cuenta**, **1 agente conectado** y hasta **5 invitaciones en 24 horas**. Un agente cuyo número nunca se conectó no
  ocupa el cupo de 1 agente; uno que sí se conectó cuenta incluso después de borrarse.
- **Control de encendido/apagado en cada página del agente:** El estado activo del agente permanece siempre visible en
  la esquina superior derecha de todas las páginas del agente en el Console, donde el dueño puede encenderlo o apagarlo
  al instante conservando su configuración e historial. Si el agente nunca se abrió, encenderlo lleva directo a lo que
  aún falta.
- **Modelos por defecto:** Jarvix mantiene una única lista predeterminada de modelos (con respaldos) compartida en el
  servicio alojado. El Console y todos los agentes creados allí siguen este valor predeterminado automáticamente—no hay
  selector de modelos que gestionar, y los cambios llegan a cada agente en su siguiente ejecución. Las aplicaciones con
  configuración propia pueden definir sus propios modelos por alias, recurriendo a la aplicación creadora y luego al
  valor predeterminado compartido.

## Estándares abiertos

Jarvix se apoya en protocolos abiertos de integración para no atar tu arquitectura a un solo framework:

- **REST + Standard Webhooks** para pedidos del backend y entrega firmada de eventos.
- **MCP** (Model Context Protocol) para usar Jarvix por tenant como servidor MCP y permitir que Jarvix use las herramientas de tu app o los Jarvix Services.
- **A2A** (Agent-to-Agent) con descubrimiento de Agent Card y delegación de tareas por JSON-RPC por tenant.
- **Clave de aplicación y OAuth 2.0** — usa la clave de tu aplicación directamente en servidores y herramientas, o cámbiala por tokens Bearer JWT de corta duración (10 minutos).
- **Agent Plugins** (`plugin.json` + `skills/`) para capabilities.

## Siguientes pasos

- Sigue la [Guía rápida](./quickstart.md) para crear tu cuenta y recorrer tu primera integración.
- O ve directo a [Usa tu agente de código](./coding-agent-skill.md) para conectar Jarvix a tu app con un prompt.
