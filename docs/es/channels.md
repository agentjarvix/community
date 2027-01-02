---
id: channels
title: Canales
description: Conecta el número de WhatsApp de un agente e integra conversaciones en tiempo real del Web Channel en tus propias páginas.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/es/docs/channels/
---

# Canales

Jarvix habla un único modelo portátil de mensajes entre canales. Tu plataforma o app conectada envía pedidos y procesa
webhooks de la misma manera tanto si la persona conversa con el agente por WhatsApp como en una conversación del Web
Channel integrada en tu propio sitio.

## Canales en el contrato `@agentjarvix/sdk` `0.7.0`

| Canal (`ChannelSchema`) | Modelo de conexión |
| --- | --- |
| **`WHATSAPP`** | Conectado por agente vinculando un número de WhatsApp con código QR o código de vinculación (`/v1/tenants/{externalTenantId}/agents/{externalAgentId}/number`), o administrado por el operador. |
| **`WEB`** | Conversación privada integrada en tu propia página o app mediante `@agentjarvix/sdk/web-channel` y tokens breves por persona (`/v1/tenants/{externalTenantId}/agents/{externalAgentId}/web/accesses`). |

Cada agente tiene su propio número de WhatsApp y sus propias conversaciones en el Web Channel. Contactos, conversaciones
y memoria permanecen aislados por agente—dos agentes del mismo tenant nunca comparten personas ni historial.

## Vinculación y sesiones de WhatsApp

- **Vinculación:** Conectar un número con `PUT /v1/tenants/{externalTenantId}/agents/{externalAgentId}/number`
  (`{ "number": "+525555550100" }`) inicia la vinculación (`CONNECTING` → `WAITING_FOR_PHONE`), devolviendo la imagen
  del código QR (`data:image/png;base64,...`) y, cuando está disponible, un `pairingCode` para Dispositivos vinculados en
  el teléfono (`GET .../number` consulta el estado en vivo; las respuestas llevan `Cache-Control: no-store` para no
  guardar códigos en caché). El teléfono escaneado debe coincidir con el número registrado (incluidas variantes del
  noveno dígito en Brasil; otro teléfono marca `WRONG_PHONE` con `wrongPhoneEnding`).
- **Sesión duradera y desconexión:** Las credenciales de sesión se guardan de forma duradera para reconectar tras
  reinicios sin escanear de nuevo. Los cortes temporales (`NO_CONNECTION`) reintentan automáticamente mientras los
  mensajes entrantes esperan respuesta. Puedes pausar la conexión con `POST .../number/disconnect` (`DISCONNECTED`) o
  liberar el número por completo con `DELETE .../number` cuando ya no pertenezca al agente. Si
  se desvincula en el teléfono (`UNLINKED`) o se agotan los intentos tras horas (`GAVE_UP`), el Runtime emite el evento
  opcional `NUMBER_STOPPED`.
- **Ritmo y calentamiento:** Los envíos de un mismo número nunca se solapan y siguen topes diarios de calentamiento. Un
  número nuevo comienza con menor volumen diario y sube durante su primera semana, reservando capacidad para responder a
  quienes escriben primero.
- **Direcciones:** Las direcciones en WhatsApp usan teléfonos E.164 (por ejemplo `+525555550199` o `+12125550199`).
  Jarvix identifica a las personas por su `personId` o tu `externalPersonId`, no solo por el número.
- **Participación en grupos:** En grupos de WhatsApp (cuando `groupsEnabled` es `true` en el agente), un deseo expresado
  al grupo para que el agente haga algo cuenta como un pedido, mientras que los elogios o charlas casuales sobre el
  agente quedan en silencio y no abren trabajo.

## Web Channel (`@agentjarvix/sdk/web-channel`)

Integra una conversación privada con un agente directamente en tu aplicación web sin exponer jamás la clave de tu
plataforma o app en el navegador:

1. **Autoriza tus orígenes web** en la plataforma con `PUT /v1/web/origins`
   (`{ "origins": ["https://app.example.com"] }`).
2. **Emite un acceso por persona** desde tu backend con
   `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/web/accesses`
   (`{ "person": { "externalPersonId": "ana" } }`), que devuelve `{ token, expiresAt }` válido por **10 minutos**.
3. **Abre el stream en el navegador** con `openWebConversation` de `@agentjarvix/sdk/web-channel`. El cliente retoma
   desde el último número de evento recibido sin perder ni repetir mensajes, renueva solo el token de 10 minutos, recibe
   eventos `message`, `activity` y `conversation` (`withTeam`), sube y descarga archivos en `/web/v1/files` y puede
   adjuntar hasta 16 KB de `context` (`{ id, ... }`) de la página abierta para esa respuesta (leído solo como
   información, nunca como orden, y disponible para tus herramientas MCP en `x-jarvix-context-id`). El agente puede
   limitar mensajes por persona cada 24 horas con `webDailyMessageLimit`.

## Trabajo entre canales y contenido portátil

Lo que alguien pide en el Web Channel puede contactar a otra persona en WhatsApp—y al revés—escribiendo siempre desde la
cuenta del agente y trayendo el resultado de vuelta a la conversación donde se pidió. Todos los canales usan el mismo
contrato portátil de mensajes:

- Texto, respuestas citadas, menciones, reacciones, ediciones y borrados.
- Multimedia: imágenes, videos, notas de voz y audio, archivos/PDFs, stickers y álbumes.
- Interacciones estructuradas: botones, tarjetas, enlaces de acción, listas, carruseles, ubicaciones, contactos,
  encuestas y acciones propuestas en la página (`ProposedActionSchema`) en el Web Channel.

Cuando un canal no soporta una combinación concreta, Jarvix falla explícitamente en lugar de descartar campos en
silencio.

## Traspaso a atención humana

Si alguien del equipo del tenant escribe manualmente en un chat desde el número del agente—o si la capability
[Human Handover](./capabilities-catalog.md#human-handover) pasa la conversación al equipo—Jarvix pausa sus respuestas en
esa conversación y envía `CONVERSATION_WITH_TEAM`. Cuando tu equipo termine, devuelve la conversación a Jarvix con
`POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/conversations/return` (o cuando el equipo le indique a
Jarvix que continúe), y Jarvix emite `CONVERSATION_BACK`.

## Siguientes pasos

- Configura tenants, agentes, apps y Ayuda del Equipo en [Tenants, agentes y apps](./tenants.md).
- Envía tu primer pedido en [Pedidos y trabajo](./requests-and-work.md).
