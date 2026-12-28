---
id: events-reference
title: Referencia de eventos
description: Catálogo completo de eventos de webhook de Jarvix Runtime, sobre, campos de payload y cabeceras Standard Webhooks.
kind: reference
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/es/docs/events-reference/
---

# Referencia de eventos

Cada aviso entregado por Jarvix Runtime—o consultado como evento no entregado en
`GET /v1/tenants/{externalTenantId}/events`—sigue el contrato `OutboxEventSchema` en `@agentjarvix/sdk/contract`.

## Sobre común y cabeceras

Cabeceras de entrega (Standard Webhooks): `webhook-id`, `webhook-timestamp` y `webhook-signature`. Consulta
[Webhooks](./webhooks.md) para verificar firmas con `verifyWebhook` y revisar la política de 8 reintentos (~28 horas).

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `id` | `string` (UUIDv7) | ID único del evento. Úsalo para ignorar duplicados. |
| `event` | `string` | Nombre del evento en las tablas siguientes. |
| `externalTenantId` | `string` | Identificador del tenant. |
| `workId` | `string \| null` | UUIDv7 del trabajo en eventos de trabajo; `null` en eventos del tenant. |
| `externalRequestId` | `string \| null` | ID del pedido cuando lo abrió tu app; `null` si nació en un chat o en eventos del tenant. |
| `sequence` | `number \| null` | Entero positivo creciente por trabajo (puede saltar tras borrar a una persona); `null` en eventos del tenant. |
| `createdAt` | `string` (ISO UTC) | Marca temporal de creación del evento. |
| `payload` | `object` | Carga específica del evento. |

Usa `ReceivedOutboxEventSchema` de `@agentjarvix/sdk/contract` para leer eventos con compatibilidad futura: eventos
nuevos de versiones futuras del Runtime llegan como `event: "UNKNOWN"` con el nombre original en `unknownEvent`, sin
fallar.

## Eventos de trabajo

Los eventos de trabajo se entregan en orden por `workId`, siguiendo `sequence`.

| Evento | Cuándo se emite | Campos del `payload` |
| --- | --- | --- |
| `WORK_STARTED` | Se abre un trabajo nuevo (por pedido de la app o en un chat). | `work` |
| `QUESTION_ASKED` | Falta una regla de negocio o dato y el Runtime pregunta a tu app. Responde antes de `answerBy` o pregunta a `team`. | `questionId`, `question`, `answerBy` |
| `APPROVAL_REQUESTED` | Una aprobación empieza a esperar visto bueno, o cambia la persona esperada. | `forWhom`, `approval` (con `approvalId` y `waitingFor`) |
| `CONFIRMATION_REQUESTED` | El trabajo llegó a un resultado propuesto y `needsApplicationConfirmation` es `true`. | `outcome` (`ProposedOutcome`) |
| `DEADLINE_PASSED` | Pasó el `deadline` del pedido; el trabajo sigue hasta el límite de insistencia sin cerrar compromisos sin nuevo visto bueno. | `deadline` |
| `PERSON_UNREACHABLE` | No se pudo alcanzar a un participante en el canal. | `person` |
| `CONTACT_REFUSED` | Un participante rechazó el contacto para este trabajo. | `person` |
| `SEND_UNCERTAIN` | Un envío agotó el tiempo de espera y se desconoce si se entregó externamente. | `messageId`, `person` (`null` en grupo) |
| `PARTICIPANT_CHANGED` | El participante responde por primera vez, contesta un aviso (`CONFIRMED`/`CANNOT`), queda para el día siguiente (`nextAttemptAt`), es `chosen` o recibe resultado (`CLOSED`/`WRONG_NUMBER`/`REFUSED`). | `forWhom`, `participant` |
| `WORK_CLOSED` | El trabajo cierra (`RESOLVED`, `FAILED` o `CANCELLED`) o se fusiona en otro trabajo. | `work` (con `outcome`), `forWhom?` |
| `WORK_REOPENED` | Un trabajo cerrado se reabre porque el problema volvió. | `reason` |
| `MESSAGE_AFTER_CLOSE` | Un participante responde después de que el trabajo cerró. | `message` |

## Eventos del tenant

Los eventos del tenant llevan `workId: null`, `externalRequestId: null` y `sequence: null`, y nunca bloquean eventos de
trabajo.

| Evento | Cuándo se emite | Campos del `payload` |
| --- | --- | --- |
| `PERSON_ERASED` | Una persona y todos sus datos fueron borrados del tenant. | `personId`, `externalPersonId`, `erasedAt` |
| `TALKED_WITH` | Opcional en el registro de tu aplicación (no hay ruta API para activarlo): alguien conversó con una persona o en un grupo. Nunca incluye el texto. | `talked`, `forPerson`, `groupId` |
| `CONTACT_CHECKED` | Opcional en el registro de tu aplicación (no hay ruta API para activarlo): la verificación de canal confirmó `REGISTERED` o `UNREGISTERED`. | `person`, `address` (E.164), `result` |
| `DO_NOT_CONTACT` | La persona pidió que no le escriban. El Runtime solo responde los mensajes que ella inicie, hasta que diga que puede volver a escribirle. | `person` |
| `ADDRESS_PROVEN` | Respuesta a `POST /people/prove-address` cuando la persona confirma el código. Todavía no se movió nada—llama a `POST /people/identify` para asignar la dirección (mientras `openWorkIds` no esté vacío, la dirección no cambia). | `person`, `address`, `currentPerson`, `openWorkIds` |
| `CONVERSATION_WITH_TEAM` | El equipo tomó el chat manualmente (`TEAM_TYPED`) o Human Handover pasó la conversación (`HANDOVER`). | `conversationId`, `withWhom`, `cause`, `summary?` |
| `CONVERSATION_BACK` | El Runtime volvió a responder en la conversación devuelta por `APPLICATION` o `TEAM_MESSAGE`. | `conversationId`, `cause` |
| `GROUP_MEMBER_JOINED` | Opcional en el registro de tu aplicación (no hay ruta API para activarlo): se envía una vez por cada persona que entra a un grupo escribiendo allí (nunca por miembros agregados por tu app), y también cuando una persona que tu tenant ya conoce agrega al Runtime a un grupo sin escribir nada (en ese caso `sourceMessageId` no coincide con ningún mensaje almacenado). | `groupId`, `groupName`, `person`, `participation`, `sourceMessageId`, `firstMember`, `newPerson`, `talkedInPrivate`, `personalAccount` |

## Siguientes pasos

- Aprende a verificar firmas y descartar duplicados en [Webhooks](./webhooks.md).
- Consulta los endpoints para responder `QUESTION_ASKED`, `APPROVAL_REQUESTED` y `CONFIRMATION_REQUESTED` en la
  [Referencia de la API](./api-reference.md).
