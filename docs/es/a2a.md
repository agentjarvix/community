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
- **Transporte:** JSON-RPC en `POST https://api.agentjarvix.com/v1/tenants/{externalTenantId}/a2a` (cada `POST` debe
  incluir `A2A-Version: 1.0`; sin esa cabecera, la llamada cuenta como versión `0.3` y se rechaza como versión no
  soportada)
- **Autenticación:** `Authorization: Bearer $JARVIX_TOKEN`—usa la clave de tu aplicación directamente en servidores y
  herramientas (nunca en el código de una página; una clave revocada deja de funcionar en hasta 10 minutos), o cámbiala
  por un token Bearer JWT OAuth de corta duración (10 minutos).
- **Skill:** una skill, `work` ("Work with people")
- **Entrada:** `application/json`
- **Salida:** `application/json` y `text/plain`
- **Capacidades:** sin streaming (`streaming: false`), sin notificaciones push (`pushNotifications: false`) y sin Agent
  Card extendido (`extendedAgentCard: false`)

## Cómo se corresponden tareas y trabajos

- **Parte de datos JSON estructurada:** Cada llamada `SendMessage` debe llevar una única parte de datos
  `application/json`. Los mensajes en texto plano se rechazan. Sin `taskId`, envía un `Request` compatible con
  `@agentjarvix/sdk/contract` para iniciar un trabajo (un `FACT` o `MESSAGE` que no abre trabajo devuelve un mensaje sin tarea). Con
  un `taskId` existente, envía los campos equivalentes de la API para ese trabajo: responder una pregunta (`questionId`),
  confirmar un objetivo (`confirmed`), nombrar a quien aprueba (`approvalId`) o cambiar el pedido.
- **Respuesta inmediata, actualizaciones asíncronas por webhook:** Jarvix no hace streaming ni envía push notifications
  A2A. Cada llamada JSON-RPC responde al instante, mientras el avance y `WORK_CLOSED` llegan al
  [webhook](./webhooks.md) de tu aplicación.
- **Listar y leer tareas:** `ListTasks` devuelve **solo trabajo en curso** (tareas abiertas). Para leer una tarea
  cerrada, llama a `GetTask` con su ID de tarea (`workId`). `CancelTask` cancela un trabajo abierto originado por
  pedido.
- **Manejo de errores:** Un rechazo de dominio llega como un error JSON-RPC cuyo `message` contiene el JSON de rechazo
  de la API REST como cadena: analízalo y comprueba su campo `error`.

## Cuándo usar A2A, REST o MCP

| Protocolo | Mejor uso |
| --- | --- |
| **REST + webhooks** | Backends que envían pedidos estructurados, gestionan tenants/personas/grupos/archivos y procesan `WORK_CLOSED` de forma asíncrona. |
| **MCP** | Un agente llamando directamente a las diez herramientas de trabajo de Jarvix y exponiendo las herramientas MCP de tu app a Jarvix. |
| **A2A** | Delegación agente-a-agente cuando tu orquestador delega conversaciones con personas a Jarvix por JSON-RPC. |

Cada trabajo abierto por A2A, MCP o REST sigue visible en `GET /v1/tenants/{externalTenantId}/work` y emite los mismos
[eventos de webhook](./events-reference.md).

## Siguientes pasos

- Revisa [MCP](./mcp.md) para integración como herramienta.
- Consulta todas las rutas REST, MCP y A2A en la [Referencia de la API](./api-reference.md).
