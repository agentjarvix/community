---
id: coding-agent-skill
title: Usa tu agente de código
description: Configura Jarvix en tu app o crea una capability con un prompt en Claude Code, Grok Build (Cursor), Codex o Lovable.
kind: guide
lastReviewedAt: 2026-12-25
canonicalUrl: https://agentjarvix.com/es/docs/coding-agent-skill/
---

# Usa tu agente de código

Puedes conectar Jarvix a una aplicación existente—o generar el esqueleto de una capability—directamente desde Claude
Code, Grok Build (antes Cursor), Codex o Lovable. Cada prompt apunta a tu agente de código hacia
`agentjarvix.com/llms.txt` o a la versión en Markdown de la página de Devs para que lea el contrato exacto de la API.

## Agregar Jarvix a una app existente

Pega este prompt en **Claude Code**, **Grok Build (Cursor)** o **Codex**:

```text
Agrega Jarvix a esta app.
Lee agentjarvix.com/llms.txt y:
1. crea el agente de mi negocio en Jarvix;
2. conecta WhatsApp, Telegram y Discord;
3. haz que la app mande pedidos (confirmar horarios,
   insistir por una respuesta, avisar al cliente);
4. recibe el resultado en un webhook.
Pregúntame antes de cualquier cobro.
```

## Crear una app nueva en Lovable

En **Lovable**, el enlace inicia una aplicación nueva, así que usa este prompt:

```text
Crea una app para mi negocio con Jarvix.
Lee agentjarvix.com/llms.txt y conecta WhatsApp.
La app manda pedidos a Jarvix (confirmar horarios, insistir por una respuesta, avisar al cliente)
y recibe el resultado en un webhook. Pregúntame antes de cualquier cobro.
```

## Planear tu integración o escribir una capability

Estos son los dos prompts técnicos de la página de Devs (`/es/desarrolladores`):

### Integrar en mi app

```text
Lee https://agentjarvix.com/es/desarrolladores.md y ayúdame a evaluar cómo integrar Jarvix en mi app:
qué mandaría como pedido, qué formato de resultado pediría y en qué parte de mi código entraría el
webhook.
```

### Escribir una capability

```text
Lee https://agentjarvix.com/es/desarrolladores.md y ayúdame a escribir una capability de Jarvix para
[describe lo que quieres que el agente haga con las personas]. Genera el plugin.json y el
skills/work/SKILL.md.
```

## Enlaces directos "Abrir en..."

Si enlazas a estas herramientas desde tu onboarding interno, codifica el texto del prompt para URL en `encodedPrompt` y
usa estos destinos. Ninguna herramienta envía el mensaje sola: la persona lo revisa y presiona Enter.

| Herramienta | Formato del enlace |
| --- | --- |
| Claude Code | `claude-cli://open?q={encodedPrompt}` |
| Grok Build (Cursor) | `https://cursor.com/link/prompt?text={encodedPrompt}` |
| Codex | `codex://new?prompt={encodedPrompt}` |
| Lovable | `https://lovable.dev/#prompt={encodedPrompt}` |

## Qué lee tu agente de código

- `https://agentjarvix.com/llms.txt` — índice de la documentación publicada por idioma.
- `https://agentjarvix.com/es/docs/llms.txt` y `llms-full.txt` — índice en español y corpus completo en Markdown.
- `https://agentjarvix.com/es/desarrolladores.md` — resumen técnico con ejemplos de REST, webhook, MCP y capability.

## Siguientes pasos

- Revisa cómo se combinan [Clientes (tenants)](./tenants.md), [Pedidos y trabajo](./requests-and-work.md) y [Webhooks](./webhooks.md).
- Consulta [Escribir una capability](./write-a-capability.md) para registrar capabilities solo de instrucciones por API.
