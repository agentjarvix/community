---
id: events-reference
title: Referencia de eventos
description: Catálogo completo de los 23 eventos de webhook de Jarvix Runtime en @agentjarvix/sdk 0.5.0, sobres, campos y cabeceras.
kind: reference
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/es/docs/events-reference/
---

# Referencia de eventos

Todo aviso entregado por Jarvix Runtime—o consultado como evento no entregado en
`GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/events`—sigue `OutboxEventSchema` de
`@agentjarvix/sdk/contract` (`0.5.0`).

## Sobre común y cabeceras

Cabeceras de entrega (Standard Webhooks): `webhook-id`, `webhook-timestamp` y `webhook-signature`. Consulta
[Webhooks](./webhooks.md) para la verificación con `verifyWebhook` y el calendario de 8 intentos (~28 horas).

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `id` | `string` (UUIDv7) | ID único del evento. Úsalo para deduplicar reintentos. |
| `event` | `string` | Nombre del evento en las tablas siguientes. |
| `externalTenantId` | `string` | Identificador del tenant. |
| `externalAgentId` | `string \| undefined` | Identificador del agente en cada evento de trabajo y de agente; omitido solo en `APP_TRIED`. |
| `workId` | `string \| null` | UUIDv7 del trabajo en eventos de trabajo; `null` en eventos de agente y de app. |
| `externalRequestId` | `string \| null` | ID del pedido cuando lo inició una app; `null` si empezó en chat o fuera de un trabajo. |
| `sequence` | `number \| null` | Entero positivo creciente dentro del trabajo (puede haber saltos tras borrar a una persona); `null` fuera de un trabajo. |
| `createdAt` | `string` (ISO UTC) | Instante de creación del evento. |
| `payload` | `object` | Contenido específico del evento. |

Usa `ReceivedOutboxEventSchema` de `@agentjarvix/sdk/contract` para leer eventos con compatibilidad hacia adelante: los
eventos agregados por una versión posterior del Runtime llegan como `event: "UNKNOWN"` con el nombre original en
`unknownEvent`, sin lanzar error.

## Eventos de trabajo

Los eventos de trabajo llevan `externalAgentId` y `workId`, y se ordenan por `sequence` dentro de cada `workId`.

| Evento | Cuándo se dispara | Campos del payload |
| --- | --- | --- |
| `WORK_STARTED` | Se abre un nuevo trabajo (por pedido o conversación). | `work`, `forWhom`, `originReference?` (devuelto por una herramienta de la app en ese turno) |
| `QUESTION_ASKED` | Falta una regla o dato del negocio y el Runtime pregunta a tu app. Responde antes de `answerBy` o el Runtime consulta al equipo del tenant. | `questionId`, `question`, `answerBy` |
| `APPROVAL_REQUESTED` | Un visto bueno empieza a esperar, o cambia la persona de quien depende. | `forWhom`, `approval` (con `approvalId` y `waitingFor`) |
| `CONFIRMATION_REQUESTED` | El trabajo llegó a un resultado propuesto y `needsAppConfirmation` es `true`. | `outcome` (`ProposedOutcome`) |
| `DEADLINE_PASSED` | Se cumplió el `deadline` del pedido; el trabajo continúa hasta el límite de follow-up sin comprometerse sin nuevo visto bueno. | `deadline` |
| `PERSON_UNREACHABLE` | No se pudo contactar a un participante en el canal. | `person` |
| `CONTACT_REFUSED` | Un participante rechazó el contacto para este trabajo. | `person` |
| `SEND_UNCERTAIN` | El envío al canal agotó el tiempo sin confirmación externa de entrega. | `messageId`, `person` (`null` en grupo) |
| `PARTICIPANT_CHANGED` | El participante responde por primera vez, contesta un aviso (`CONFIRMED`/`CANNOT`), queda retenido para el día siguiente (`nextAttemptAt`), es elegido (`chosen`) o recibe un resultado (`CLOSED`/`WRONG_NUMBER`/`REFUSED`). | `forWhom`, `participant` |
| `WORK_CLOSED` | El trabajo termina (`RESOLVED`, `FAILED` o `CANCELLED`) o se fusiona en otro. | `work` (con `outcome`), `forWhom` |
| `WORK_REOPENED` | Un trabajo cerrado se reabre porque el problema volvió. | `reason`, `forWhom` |
| `MESSAGE_AFTER_CLOSE` | Un participante envía una respuesta después de cerrado el trabajo. | `message`, `requester?`, `updatesGoTo?` |

## Eventos de agente y de app

Los eventos fuera de un trabajo tienen `workId: null`, `externalRequestId: null` y `sequence: null`, y nunca retienen la
entrega de eventos de trabajo.

| Evento | Cuándo se dispara | Campos del payload |
| --- | --- | --- |
| `PERSON_ERASED` | Se borraron una persona y todos sus datos del agente. | `personId`, `externalPersonId`, `erasedAt` |
| `TALKED_WITH` | Opcional en el registro de la plataforma (`AppNoticeSchema`): alguien habló con una persona o en un grupo. Nunca incluye el texto dicho. | `talked`, `forPerson`, `groupId` |
| `CONTACT_CHECKED` | Opcional en el registro de la plataforma (`AppNoticeSchema`): la verificación en el canal confirmó `REGISTERED` o `UNREGISTERED`. | `person`, `address` (E.164), `result` |
| `DO_NOT_CONTACT` | La persona pidió no recibir mensajes. El Runtime pasa a responder solo cuando ella escriba primero, hasta que vuelva a autorizarlo. | `person` |
| `ADDRESS_PROVEN` | Respuesta a `POST .../people/prove-address` al confirmar el código. Aún no cambió nada—llama a `POST .../people/identify` para asignar la dirección (mientras `openWorkIds` no esté vacío, la dirección no se mueve). | `person`, `address`, `currentPerson`, `openWorkIds` |
| `CONVERSATION_WITH_TEAM` | El equipo del tenant tomó el chat (`TEAM_TYPED`) o Human Handover lo transfirió (`HANDOVER`). | `conversationId`, `withWhom`, `cause`, `summary?` |
| `CONVERSATION_BACK` | El Runtime volvió a responder en una conversación devuelta por `APP` o `TEAM_MESSAGE`. | `conversationId`, `cause` |
| `GROUP_MEMBER_JOINED` | Opcional en el registro de la plataforma (`AppNoticeSchema`): se envía una vez por cada persona que entra a un grupo activo (`OBSERVE` o `PARTICIPATE`) escribiendo allí, nunca para miembros añadidos por una app. | `groupId`, `groupName`, `person`, `participation`, `sourceMessageId`, `firstMember`, `newPerson`, `talkedInPrivate`, `personalAccount` |
| `NUMBER_STOPPED` | Opcional en el registro de la plataforma (`AppNoticeSchema`): el número de WhatsApp del agente dejó de atender (`UNLINKED` en el teléfono o `GAVE_UP` tras horas reintentando; nunca se envía por caídas temporales ni desconexión vía API). | `reason` (`UNLINKED` \| `GAVE_UP`) |
| `GROUP_QUIET` | Respuesta única a `POST .../groups/{groupId}/quiet-notice` cuando nadie escribe en el grupo durante `afterSeconds`. | `groupId` |
| `APP_TRIED` | Evento único de prueba enviado al llamar `POST /v1/tenants/{externalTenantId}/apps/{appId}/try` (incluye `externalTenantId`, sin `externalAgentId`). | `{}` |

## Siguientes pasos

- Aprende a verificar firmas y deduplicar entregas en [Webhooks](./webhooks.md).
- Consulta las rutas que responden a `QUESTION_ASKED`, `APPROVAL_REQUESTED` y `CONFIRMATION_REQUESTED` en la
  [Referencia de API](./api-reference.md).
