---
id: a2a
title: A2A
description: Consulta el Agent Card de un tenant y delega conversaciones con personas a Jarvix desde otro agente de IA por A2A.
kind: guide
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/es/docs/a2a/
---

# A2A

Si ya tienes un agente de IA, el protocolo abierto **Agent-to-Agent (A2A)** te permite conservarlo y delegar en Jarvix
las conversaciones con personas. Cada tenant expone un Agent Card A2A y un endpoint JSON-RPC de tareas donde cada
tarea corresponde directamente a un trabajo de Jarvix.

## Consultar el Agent Card del tenant

Cada tenant expone su propio Agent Card A2A en:

```bash
curl https://api.agentjarvix.com/v1/tenants/gimnasio-movimiento/a2a/.well-known/agent-card.json \
  -H "Authorization: Bearer $JARVIX_TOKEN"
```

La tarjeta declara:

- **Nombre:** `Jarvix Runtime`
- **Transporte:** JSON-RPC en `https://api.agentjarvix.com/v1/tenants/{externalTenantId}/a2a`
- **Autenticación:** `Authorization: Bearer $JARVIX_TOKEN`—usa la clave de tu aplicación directamente en servidores y
  herramientas (nunca en el código de una página; una clave revocada deja de funcionar en hasta 10 minutos), o cámbiala
  por un token Bearer JWT OAuth de corta duración (10 minutos).
- **Skill:** `work` (entrada `application/json`; salida `application/json` y `text/plain`)

## Cuándo usar A2A, REST o MCP

| Protocolo | Mejor uso |
| --- | --- |
| **REST + webhooks** | Backends que envían pedidos estructurados y procesan `WORK_CLOSED` de forma asíncrona. |
| **MCP** | Llamar a Jarvix como servidor MCP por tenant y permitir que Runtime use las herramientas de tu app o los Jarvix Services. |
| **A2A** | Delegación agente-a-agente cuando tu orquestador delega conversaciones con personas a Jarvix por JSON-RPC. |

Cada trabajo abierto por A2A, MCP o REST sigue visible en `GET /v1/tenants/{externalTenantId}/work` y emite los mismos
[eventos de webhook](./events-reference.md).

## Siguientes pasos

- Revisa [MCP](./mcp.md) para integración como herramienta.
- Consulta todas las rutas REST, MCP y A2A en la [Referencia de la API](./api-reference.md).
