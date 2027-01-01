---
id: a2a
title: A2A
description: Descubre el Agent Card de un agente y delega conversaciones humanas a Jarvix desde otro agente de IA por JSON-RPC.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/es/docs/a2a/
---

# A2A

Si ya cuentas con un agente de IA, el protocolo abierto **Agent-to-Agent (A2A)** te permite conservar tu orquestador y
delegar las conversaciones con personas a Jarvix. Cada agente de un tenant expone un Agent Card A2A y un endpoint
JSON-RPC donde cada tarea corresponde directamente a un trabajo de Jarvix.

## Descubrir el Agent Card de un agente

Cada agente expone su propio Agent Card A2A en:

```bash
curl "$JARVIX_URL/v1/tenants/northside-fitness/agents/front-desk/a2a/.well-known/agent-card.json" \
  -H "Authorization: Bearer $JARVIX_TOKEN"
```

El card anuncia:

- **Nombre:** `Jarvix Runtime`
- **Transporte:** JSON-RPC en `POST $JARVIX_URL/v1/tenants/{externalTenantId}/agents/{externalAgentId}/a2a` (cada `POST`
  debe incluir `A2A-Version: 1.0`; sin esa cabecera, la llamada cuenta como versión `0.3` y se rechaza como versión no
  soportada)
- **Autenticación:** `Authorization: Bearer $JARVIX_TOKEN`—usa la clave de una app conectada directamente en servidores
  y herramientas (nunca en código de navegador o página; una clave revocada se detiene al instante) o un JWT Bearer
  OAuth de 10 minutos.
- **Skill:** una única skill, `work` ("Work with people")
- **Modo de entrada:** `application/json`
- **Modos de salida:** `application/json` y `text/plain`
- **Capacidades del protocolo:** sin streaming (`streaming: false`), sin push notifications (`pushNotifications: false`)
  y sin Agent Card extendido (`extendedAgentCard: false`)

## Cómo se mapean las tareas a trabajos

- **Parte de datos JSON estructurada:** Toda llamada `SendMessage` debe llevar una sola parte de datos
  `application/json`. Los mensajes en texto plano se rechazan. Como la URL ya nombra `{externalTenantId}` y
  `{externalAgentId}`, puedes omitirlos o repetir los valores de la ruta. Sin `taskId`, envía un `Request` conforme a
  `@agentjarvix/sdk/contract` para iniciar trabajo (un `FACT` o `MESSAGE` que no abre trabajo devuelve un mensaje sin
  tarea). Con un `taskId` existente, envía los campos correspondientes de la API para ese trabajo: responder pregunta
  (`questionId`), confirmar objetivo (`confirmed`), indicar aprobador (`approvalId`) o modificar el pedido.
- **Respuesta inmediata y avances vía webhook:** Jarvix no hace streaming ni envía push notifications A2A. Cada llamada
  JSON-RPC responde al instante, mientras que el avance y `WORK_CLOSED` llegan al [webhook](./webhooks.md) de tu
  plataforma o app.
- **Listar y leer tareas:** `ListTasks` devuelve **solo trabajos en curso** (tareas abiertas). Para leer una tarea
  cerrada, llama a `GetTask` con su ID (`workId`). `CancelTask` cancela un trabajo abierto respaldado por un pedido.
- **Manejo de errores:** Un rechazo de dominio llega como error JSON-RPC cuyo `message` contiene el JSON de rechazo de
  la API REST serializado: haz el parse y revisa su campo `error`.

## Cuándo usar A2A frente a REST o MCP

| Protocolo | Mejor caso de uso |
| --- | --- |
| **REST + webhooks** | Servicios backend que envían pedidos estructurados, administran tenants/apps/agentes/personas/grupos/archivos y procesan `WORK_CLOSED` de forma asíncrona. |
| **MCP** | Un cliente de IA que llama directamente a las diez herramientas de trabajo de un agente y expone herramientas MCP de la plataforma a Jarvix. |
| **A2A** | Delegación entre agentes donde tu orquestador entrega conversaciones humanas a un agente Jarvix por JSON-RPC. |

Todo trabajo abierto por A2A, MCP o REST sigue visible en
`GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/work` y emite los mismos
[eventos de webhook](./events-reference.md).

## Siguientes pasos

- Revisa [MCP](./mcp.md) para integración a nivel de herramientas.
- Consulta todas las rutas HTTP, MCP y A2A en la [Referencia de API](./api-reference.md).
