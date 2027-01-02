---
id: coding-agent-skill
title: Usa tu agente de código
description: Configura Jarvix en tu app o crea una capability con un prompt en Claude Code, Grok Build (Cursor), Codex o Lovable.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/es/docs/coding-agent-skill/
---

# Usa tu agente de código

Puedes conectar Jarvix a una aplicación existente—o generar el esqueleto de una capability—directamente desde Claude
Code, Grok Build (antes Cursor), Codex o Lovable. Cada prompt apunta a tu agente de código hacia
`agentjarvix.com/llms.txt` o a la versión en Markdown de la página de Devs para que lea el contrato exacto de la API.

## Agregar Jarvix a una app existente

Antes, en `console.agentjarvix.com`, crea la cuenta y el agente, conecta WhatsApp y crea la clave de la app. Tu agente
de código también va a necesitar la dirección del agente, que está en **Apps conectadas**. Crear tenants por la API es
solo para una plataforma registrada por Jarvix.

Pega este prompt en **Claude Code**, **Grok Build (Cursor)** o **Codex**:

```text
Agrega Jarvix a esta app.
Ya creé la cuenta y el agente en console.agentjarvix.com
y conecté WhatsApp ahí.
Lee agentjarvix.com/llms.txt y:
1. haz que la app mande pedidos al agente (confirmar horarios,
   insistir por una respuesta, avisar al cliente);
2. recibe el resultado en un webhook, verificando la firma.
La clave de la app está en los secretos como JARVIX_TOKEN.
Si no está, pídeme guardarla. Nunca me pidas pegarla aquí.
La dirección del agente está en Apps conectadas, en el panel. Pídemela si la necesitas.
Pregúntame antes de cualquier cobro.
```

## Crear una app nueva en Lovable

En **Lovable**, el enlace inicia una aplicación nueva, así que usa este prompt:

```text
Crea una app para mi negocio con Jarvix.
Ya creé la cuenta y el agente en console.agentjarvix.com y conecté WhatsApp ahí.
Lee agentjarvix.com/llms.txt. La app manda pedidos al agente (confirmar horarios, insistir por una respuesta, avisar al cliente)
y recibe el resultado en un webhook. La clave de la app va en los secretos como JARVIX_TOKEN:
pídeme guardarla ahí, nunca pegarla aquí.
La dirección del agente está en Apps conectadas, en el panel. Pídemela si la necesitas. Pregúntame antes de cualquier cobro.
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

## Pide a Jarvix desde tu agente de código

Pega este bloque en el `AGENTS.md` o el `CLAUDE.md` de tu proyecto. A partir de ahí, cuando tu app necesite algo que
Jarvix no hace, o encuentre un error en él, tu agente de código abre un issue en
[`agentjarvix/community`](https://github.com/agentjarvix/community). El bloque queda en inglés, el idioma de los
issues.

```markdown
## Requests to Jarvix

When this project needs something Jarvix doesn't do, or finds an error in it,
open an issue at https://github.com/agentjarvix/community.

- First, check whether it already exists:
  `gh issue list -R agentjarvix/community --state all --search "<subject>"`. If it does, comment there.
- One issue per need, in English, with `gh issue create -R agentjarvix/community`.
  Start the title with `[Request]` for a need or `[Bug]` for an error.
- Without `gh`, give the person the form to fill in:
  https://github.com/agentjarvix/community/issues/new?template=app-request.yml for a request,
  https://github.com/agentjarvix/community/issues/new?template=bug-report.yml for a bug.
- In a request, say what the app needs, what happens without it, whether it blocks real customers,
  and how to know that it is solved.
- In a bug, say what happened, what you expected and how to reproduce it.
- Describe the need, not the solution.
- The repository is PUBLIC: no customer names or data, phone numbers, conversations, passwords,
  keys or internal addresses. Leave out this project's name if it isn't public.
- Before you publish, show the person the text and wait for their OK.
- Security problems don't go in an issue: follow
  https://github.com/agentjarvix/community/blob/main/SECURITY.md.
- The answer comes in the issue itself.
```

Usa el GitHub CLI (`gh`) con sesión iniciada. Sin él, abre tú mismo el
[formulario de pedido](https://github.com/agentjarvix/community/issues/new?template=app-request.yml) o el
[de bug](https://github.com/agentjarvix/community/issues/new?template=bug-report.yml). La respuesta llega en el
propio issue, y no todo pedido se vuelve parte de Jarvix.

## Qué lee tu agente de código

- `https://agentjarvix.com/llms.txt` — índice de la documentación publicada por idioma.
- `https://agentjarvix.com/es/docs/llms.txt` y `llms-full.txt` — índice en español y corpus completo en Markdown.
- `https://agentjarvix.com/es/desarrolladores.md` — resumen técnico con ejemplos de REST, webhook, MCP y capability.

## Siguientes pasos

- Revisa cómo se combinan [Tenants, agentes y apps](./tenants.md), [Pedidos y trabajo](./requests-and-work.md) y [Webhooks](./webhooks.md).
- Consulta [Escribir una capability](./write-a-capability.md) para registrar capabilities de plataforma solo de instrucciones por API.
