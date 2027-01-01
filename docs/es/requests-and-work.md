---
id: requests-and-work
title: Pedidos y trabajo
description: Envía objetivos, conversaciones, hechos y mensajes a un agente; configura mandatos, aprobaciones, esquemas de resultado, cambios y cancelaciones.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/es/docs/requests-and-work/
---

# Pedidos y trabajo

Un **pedido** (`Request`) es lo que tu plataforma o app conectada envía a un agente en Jarvix. **Trabajo** (`Work`) es
lo que ese agente hace para cumplirlo—hablar con personas en los canales, esperar respuestas, consultar al equipo o a la
app cuando hace falta, solicitar aprobaciones y devolver un resultado estructurado con evidencia.

Todo trabajo tiene solo dos estados: `OPEN` y `CLOSED`. Mientras `status` es `OPEN`, `waitingFor` indica qué espera
(`REQUESTER`, `EXTERNAL`, `INTERVENTION`, `TEAM` o `null`).

## Cuatro tipos de pedido

- **`OBJECTIVE`** — entrega una meta al agente (por ejemplo, reunir tres presupuestos o reprogramar citas). Requiere
  `goal`.
- **`CONVERSATION`** — pide al agente conducir una única conversación enfocada con una persona. Requiere `goal`.
- **`FACT`** — informa un evento de dominio (por ejemplo, una factura vencida) para que una capability activa que
  despierta en `APP_FACT` reaccione. Requiere `fact`.
- **`MESSAGE`** — envía un texto palabra por palabra, una sola vez, a una `person` en privado o a un `groupId`, con
  `texts` en 1 a 10 idiomas (elegido según el idioma de la conversación o el predeterminado del agente). No abre trabajo
  (`work: []`) y sigue enviándose incluso cuando `workEnabled` es `false` en el agente.

## Enviar un objetivo

Envía `POST $JARVIX_URL/v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests`. Reenviar el mismo
`externalRequestId` al mismo agente es idempotente y devuelve `200 OK` con el trabajo existente sin duplicarlo
(`201 Created` en el primer envío). Asegúrate de que cualquier capability citada en `capabilitySettings` (como
`negotiation` abajo) esté activa en el agente. La primera vez que nombres a una persona, incluye `addresses`; `approver`
acepta solo el ID de alguien ya conocido o nombrado en el mismo pedido. Pasa contactos candidatos en `people` (o deja
que el agente descubra proveedores mediante un service conectado como `providers`):

```ts
const response = await fetch(
  `${process.env.JARVIX_URL}/v1/tenants/northside-fitness/agents/front-desk/requests`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.JARVIX_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      kind: "OBJECTIVE",
      externalTenantId: "northside-fitness",
      externalAgentId: "front-desk",
      externalRequestId: "storefront-painting",
      goal: "Conseguir tres presupuestos para pintar la fachada antes del viernes",
      onBehalfOf: {
        externalPersonId: "gym-owner",
        name: "Dana Reed",
        addresses: [{ channel: "WHATSAPP", address: "+525555550199" }],
      },
      approver: { externalPersonId: "gym-owner" },
      capabilitySettings: { negotiation: { limits: "Hasta USD 3,000" } },
      deadline: "2027-01-08T18:00:00-06:00",
      resultSchema: {
        type: "object",
        properties: {
          quotes: {
            type: "array",
            items: {
              type: "object",
              properties: {
                provider: { type: "string" },
                price: { type: "number" },
                startDate: { type: "string" },
              },
              required: ["provider", "price"],
            },
          },
        },
        required: ["quotes"],
      },
    }),
  },
);

const { work } = await response.json(); // work[0].workId, work[0].status === "OPEN"
```

La respuesta es `{ work: [...], next: null }` (los pedidos `FACT` y `MESSAGE` devuelven `work: []`). `PATCH` y `cancel`
devuelven el mismo formato `{ work: [...], next: null }`.

## Hablar con varias personas

Hablar con varias personas por un mismo objetivo forma parte de Jarvix Runtime—no es una capability que haya que
activar. Pasa candidatos en `people` (o deja que el agente los descubra con un service); el runtime habla con hasta
`maximumActiveContacts` a la vez (por defecto `3` en el agente), omite números sin cuenta en el canal, mantiene cada
propuesta separada con su mensaje como evidencia y avisa con cortesía a los demás contactos cuando se elige una opción.

## Avances, respuestas tardías y mensajes citados

- **Avances solo cuando aportan:** Jarvix envía avisos de progreso únicamente cuando la persona puede decidir o actuar
  ahora con la novedad, o cuando cambia lo que se le dijo que esperara—agrupando pasos menores en el siguiente mensaje
  en lugar de mandar avisos ruidosos. Las respuestas a lo que escribió la persona, solicitudes de aprobación, asuntos
  urgentes, recordatorios pedidos y el cierre del trabajo salen al instante. Un primer precio espera a la oferta
  completa (dentro de la espera normal del trabajo).
- **Respuestas después del cierre:** Cuando un participante responde tras haberse cerrado un trabajo, Jarvix informa a
  tu aplicación para quién era el trabajo y adónde van sus novedades—el grupo o la persona en privado—para que la
  respuesta tardía llegue al lugar correcto (pasando al privado de quien lo pidió si Jarvix ya no puede escribir en ese
  grupo).
- **Los mensajes citados identifican el pedido:** Cuando alguien responde citando un mensaje que Jarvix envió por un
  pedido—por ejemplo contestando "listo" en uno de varios recordatorios parecidos—Jarvix sabe exactamente de qué pedido
  vino ese mensaje sin tener que adivinar ni preguntar cuál era.

## Grupos y archivos en un pedido

- **Escribir en grupos (`groups` y `answersBelongTo`):** Pasa hasta 20 elementos en `groups`, cada uno con
  `{ groupId, text }`. El trabajo puede escribir en esos grupos y todo mensaje enviado al grupo se redacta **solo a
  partir de ese `text`**—el resto del pedido queda privado. En pedidos `OBJECTIVE` y `CONVERSATION`, el campo opcional
  `answersBelongTo: { groupId }` guarda la respuesta privada de un miembro a lo preguntado en la memoria de ese grupo en
  lugar de su memoria personal.
- **Enviar archivos (`files`):** Sube primero el archivo con
  `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/files?fileName=...` (bytes crudos en el cuerpo y MIME
  type en `Content-Type`), que devuelve `201 Created` con `{ fileId, contentType, byteSize, fileName? }`. Referencia los
  archivos en `files: [{ fileId, caption? }]` dentro del pedido (hasta 20 archivos). El Runtime envía archivos de
  pedidos **únicamente en chats privados, nunca en grupos**.

## Mandato y aprobaciones

Cada trabajo lleva un **mandato** formado por el pedido y sus aprobaciones:

- `onBehalfOf` indica para quién se hace el trabajo (si se omite, el trabajo es de la propia app). Cuando una persona
  pide al agente contactar a un tercero, la opción `speaksFor` del agente (`BUSINESS`, por defecto, o `REQUESTER`)
  controla si el agente escribe en nombre del negocio—resguardando teléfono y nombre completo de quien pidió—o en nombre
  del solicitante.
- Hablar siempre es libre. Cada elemento en `actions` declara `approval: "FREE"` o `approval: "REQUIRED"` (por defecto).
  Un agente puede exigir más aprobaciones con `approvalRequirements`, nunca menos.
- **Quién aprueba:** Jarvix resuelve el aprobador en este orden: (1) `approver` de la acción, (2)
  `approvalRequirements` del agente, (3) `approver` del pedido y (4) `onBehalfOf`. Si ninguno está definido, emite
  `APPROVAL_REQUESTED` con `waitingFor: null` y espera llamada en
  `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/{workId}/approvals/{approvalId}/approver`.
- Si `approvalEnabled` es `false` en el agente, las acciones que requieren aprobación esperan y **nunca se ejecutan**
  sin un visto bueno.
- Una aprobación cubre una oferta exacta (o una página, valores y botón exactos en un sitio). Si cambian el precio, las
  condiciones o los campos, Jarvix vuelve a preguntar. Los límites preautorizados (como `"Hasta USD 3,000"`) solo
  cierran automáticamente cuando la capability [Negotiation](./capabilities-catalog.md#negotiation) está activa.
- Quien dio un visto bueno puede retirarlo (`WITHDRAWN`) antes de que se ejecute la acción.

## Horarios de contacto y urgencia

Por defecto (`validOutsideHours: false`), el agente inicia contactos salientes solo dentro de su `contactHours`. Usar
`validOutsideHours: true` solo se permite cuando `urgency` es `HIGH` o `EMERGENCY`.

## Modificar, cancelar y cerrar trabajo

- **Modificar en curso:**
  `PATCH /v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests/{externalRequestId}` actualiza campos como
  `goal`, `people`, `groups`, `files`, `approver`, `deadline`, `appAnswerMinutes`, `capabilitySettings` o
  `resultSchema`.
- **Cancelar:** `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests/{externalRequestId}/cancel`
  cierra el trabajo como `CANCELLED` y envía un mensaje breve a quienes ya fueron contactados avisando que ya no hace
  falta. Envía siempre un cuerpo JSON—incluso `{}`—con `Content-Type: application/json` (`reason` es opcional); sin
  cuerpo devuelve `400`.
- **Confirmación de la app:** Define `needsAppConfirmation: true` si tu app debe confirmar el cierre antes de terminar.
  Jarvix emite `CONFIRMATION_REQUESTED` y tu app responde en
  `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/{workId}/confirm`.
- **Resultado estructurado:** Al cerrarse, `WORK_CLOSED` entrega `outcome.result` (`RESOLVED`, `FAILED` o `CANCELLED`),
  `outcome.summary`, `outcome.data` (según `resultSchema`, incluidos datos parciales si falla),
  `outcome.failureReason` (en `FAILED`) y `outcome.evidence` (`REQUESTER_CONFIRMATION`, `PARTICIPANT_CONFIRMATION` u
  `OBSERVED_RESULT`).

## Siguientes pasos

- Procesa `WORK_CLOSED` y `APPROVAL_REQUESTED` en [Webhooks](./webhooks.md).
- Consulta todas las rutas de pedidos y trabajo en la [Referencia de API](./api-reference.md).
