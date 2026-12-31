---
id: channels
title: Canales
description: Conecta WhatsApp (oficial y Web), Telegram, Microsoft Teams, Slack y Discord y mantén activas las sesiones de cada tenant.
kind: guide
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/es/docs/channels/
---

# Canales

Jarvix usa un único contrato portable de mensajes en todos los canales. Tu aplicación envía pedidos y procesa webhooks
de la misma manera, ya sea que la persona responda por WhatsApp, Telegram, Microsoft Teams, Slack o Discord.

## Canales compatibles

| Canal | Forma de conexión |
| --- | --- |
| **WhatsApp (oficial)** | Integración con la API oficial de WhatsApp Business. |
| **WhatsApp (Web)** | Conectado vinculando WhatsApp Web con código QR o código de vinculación. |
| **Telegram** | Conexión de bot para chats directos y grupos. |
| **Microsoft Teams** | Conexión de bot para canales de equipo y chats directos. |
| **Slack** | Conexión de app/bot para canales del workspace y mensajes directos. |
| **Discord** | Conexión de bot para canales del servidor y mensajes directos. |

Cada tenant conecta sus propios números y bots como parte de la configuración del tenant. El contrato del Runtime
acepta `WHATSAPP`, `TELEGRAM`, `TEAMS`, `SLACK` y `DISCORD`, manteniendo contactos, conversaciones y memoria aislados
por tenant.

## Cómo funcionan la vinculación y las sesiones en WhatsApp

- **Vinculación:** Registrar un número de WhatsApp devuelve un código QR y un código de vinculación para "Dispositivos
  vinculados" en el teléfono. El número escaneado debe coincidir con el registrado.
- **Autenticación durable:** Las credenciales de sesión se guardan de forma durable, así que los reinicios reconectan
  sin pedir un nuevo escaneo.
- **Desconexión y cierre de sesión:** Las caídas temporales reconectan automáticamente con backoff mientras los envíos
  esperan en cola. Si WhatsApp cierra la sesión, las credenciales locales se limpian, la cola se conserva sin duplicar
  envíos y los trabajos continúan en cuanto vuelves a vincular el número.
- **Ritmo y calentamiento:** Los envíos desde un mismo número nunca se superponen y respetan límites diarios de
  calentamiento. Un número nuevo empieza con menor volumen y sube durante su primera semana, reservando cupo para
  responder a quien escribe.
- **Direcciones:** Las direcciones de WhatsApp usan formato E.164 (por ejemplo `+525512345678`). Jarvix identifica a
  las personas por sus propios IDs o por tu `externalPersonId`, no solo por el número de teléfono.
- **Participación en grupos:** En grupos de WhatsApp, un deseo expresado al grupo para que el asistente haga algo
  cuenta como un pedido y se responde, mientras que los elogios o comentarios sobre el asistente quedan en silencio y
  no abren trabajo.
- **Copias de mensajes y borrado:** La conexión de WhatsApp conserva una copia de los mensajes enviados y recibidos en
  el número aparte del almacén de conversaciones del Runtime (por ahora sin plazo automático de vencimiento). Borrar a
  una persona en el Runtime no elimina sus mensajes de la conexión de WhatsApp, y el agente advierte a la persona sobre
  esto antes de borrar sus datos.

## Contenido portable entre canales

Cada canal traduce los mensajes al mismo contrato portable de mensajes:

- Texto, respuestas citadas, menciones, reacciones, ediciones y eliminaciones.
- Medios: imágenes, videos, notas de voz y audio, archivos/PDFs, stickers y álbumes.
- Interacciones estructuradas: botones, tarjetas, enlaces de acción, listas, carruseles, ubicación, contactos y encuestas.

Cuando un canal no admite una combinación específica, Jarvix falla explícitamente en lugar de descartar campos en
silencio.

## Pase a humano en un canal conectado

Si alguien del equipo del tenant escribe a mano en un chat desde el número del tenant—o si la capability
[Human Handover](./capabilities-catalog.md#human-handover) pasa la conversación al equipo—Jarvix deja de responder en
esa conversación y envía `CONVERSATION_WITH_TEAM`. Cuando el equipo termine, devuelve la conversación a Jarvix con
`POST /v1/tenants/{externalTenantId}/conversations/return` (o cuando el equipo indique que continúe), y Jarvix emite
`CONVERSATION_BACK`.

## Siguientes pasos

- Configura horarios, grupos y equipo en [Clientes (tenants)](./tenants.md).
- Envía tu primer pedido en [Pedidos y trabajo](./requests-and-work.md).
