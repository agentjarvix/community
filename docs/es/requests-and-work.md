---
id: requests-and-work
title: Pedidos y trabajo
description: Envía objetivos, conversaciones y hechos; configura mandato, aprobaciones, esquema de resultado, cambios y cancelación.
kind: guide
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/es/docs/requests-and-work/
---

# Pedidos y trabajo

Un **pedido** es lo que tu aplicación envía a Jarvix. Un **trabajo** es lo que Jarvix hace para cumplirlo—conversar
con personas en los canales, esperar respuestas, pedir visto bueno y devolver un resultado estructurado con evidencia.

Un trabajo tiene solo dos estados: `OPEN` y `CLOSED`. Mientras `status` es `OPEN`, `waitingFor` indica qué está
esperando (`REQUESTER`, `EXTERNAL`, `INTERVENTION` o `null`).

## Cuatro tipos de pedido

- **`OBJECTIVE`** — entrega a Jarvix un objetivo completo (por ejemplo, conseguir tres presupuestos o confirmar citas).
  Exige `goal`.
- **`CONVERSATION`** — pide a Jarvix una conversación puntual con una persona. Exige `goal`.
- **`FACT`** — comunica un hecho del dominio (por ejemplo, un pago vencido) para que una capability activa que despierta
  con `APPLICATION_FACT` reaccione a él. Exige `fact`.
- **`MESSAGE`** — envía un texto palabra por palabra, una vez, a una `person` en privado o a un `groupId`, con `texts`
  en 1 a 10 idiomas (elegido según el idioma de la conversación, o el del tenant). No abre trabajo (`work: []`).

## Mandar un objetivo

Envía `POST https://api.agentjarvix.com/v1/tenants/{externalTenantId}/requests`. Reenviar el mismo `externalRequestId`
es idempotente y devuelve `200 OK` con el trabajo existente sin duplicarlo (`201 Created` en el primer envío). Toda
capability referenciada en `capabilitySettings` (como `negotiation` abajo) debe estar activada en el tenant. La primera
vez que nombres a una persona debes incluir `addresses`; `approver` solo acepta el ID de alguien ya conocido o
declarado en el mismo pedido. Como este ejemplo omite `people`, encontrar pintores requiere un service conectado (como
`providers`), o puedes listar los contactos en `people`:

```ts
const response = await fetch(
  "https://api.agentjarvix.com/v1/tenants/gimnasio-movimiento/requests",
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.JARVIX_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      kind: "OBJECTIVE",
      externalTenantId: "gimnasio-movimiento",
      externalRequestId: "pintura-fachada",
      goal: "Conseguir tres presupuestos para pintar la fachada antes del viernes",
      onBehalfOf: {
        externalPersonId: "dueno-gimnasio",
        name: "Sofía Morales",
        addresses: [{ channel: "WHATSAPP", address: "+525512345678" }],
      },
      approver: { externalPersonId: "dueno-gimnasio" },
      capabilitySettings: { negotiation: { limits: "Hasta MX$13,000" } },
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

El cuerpo de respuesta es `{ work: [...], next: null }` (los pedidos `FACT` y `MESSAGE` empiezan con `work: []`). `PATCH` y `cancel`
responden con la misma forma `{ work: [...], next: null }`.

## Conversar con varias personas

Hablar con varias personas por un mismo objetivo forma parte del núcleo de Jarvix Runtime—no es una capability que se
active. Pasa los contactos en `people` (o deja que Jarvix los busque con un service); el runtime habla hasta con
`maximumActiveContacts` personas a la vez (valor por defecto `3`), omite números sin registro, guarda cada oferta por
separado con su mensaje como evidencia y avisa con cortesía a los demás cuando se elige una opción.

## Actualizaciones, respuestas tardías y mensajes citados

- **Actualizaciones solo cuando vale la pena avisar:** Jarvix envía novedades del avance solo cuando la persona puede
  decidir o hacer algo con ellas ahora, o cuando cambia lo que se le había dicho esperar—agrupando pasos menores en el
  siguiente mensaje en lugar de enviar avisos innecesarios. La respuesta a lo que escribió la persona, un pedido de
  visto bueno, algo urgente, un recordatorio pedido y el cierre del trabajo siempre se envían de inmediato. Un primer
  precio espera a la oferta completa (dentro de la espera normal del trabajo).
- **Respuesta tardía después del cierre:** Cuando un participante responde después de que el trabajo cerró, Jarvix
  indica a tu aplicación para quién se hizo el trabajo y adónde van sus actualizaciones—su grupo o la persona en
  privado—para que la respuesta llegue al lugar correcto (o en privado a quien lo pidió si Jarvix ya no puede escribir
  en ese grupo).
- **El mensaje citado identifica el pedido:** Cuando una persona responde citando un mensaje que Jarvix envió por un
  pedido—por ejemplo respondiendo "hecho" sobre uno de varios recordatorios parecidos—Jarvix sabe exactamente a qué
  pedido corresponde ese mensaje citado, sin tener que adivinar ni preguntar cuál era.

## Grupos y archivos en un pedido

- **Escribir en grupos (`groups`):** Pasa hasta 20 entradas en `groups`, cada una con `{ groupId, text }`. El trabajo
  puede escribir en esos grupos, y cualquier mensaje enviado a un grupo se redacta **solo a partir de ese `text`**—el
  resto del pedido se mantiene privado.
- **Enviar archivos (`files`):** Sube el archivo primero con `POST /v1/tenants/{externalTenantId}/files?fileName=...`
  (bytes sin procesar en el cuerpo y el tipo MIME en `Content-Type`), que devuelve `201 Created` con
  `{ fileId, contentType, byteSize, fileName? }`. Referencia los archivos subidos en `files: [{ fileId, caption? }]` en
  el pedido (hasta 20 archivos). El Runtime envía archivos de pedido **solo en chats privados, nunca en grupos**.

## Mandato y aprobaciones

Cada trabajo tiene un **mandato** formado por el pedido y sus vistos buenos:

- `onBehalfOf` indica en nombre de quién habla Jarvix (si se omite, el trabajo es en nombre del tenant). Jarvix nunca
  representa a la otra parte.
- Conversar siempre es libre. Cada acción en `actions` declara `approval: "FREE"` o `approval: "REQUIRED"` (por
  defecto). El tenant puede exigir más aprobaciones con `approvalRequirements`, nunca menos.
- **Quién da el visto bueno:** Jarvix resuelve al aprobador en este orden: (1) el `approver` de la acción, (2) las
  `approvalRequirements` del tenant, (3) el `approver` del pedido y (4) `onBehalfOf`. Si no hay ninguno, emite
  `APPROVAL_REQUESTED` con `waitingFor: null` y espera a que tu app llame a
  `POST /v1/tenants/{externalTenantId}/work/{workId}/approvals/{approvalId}/approver`.
- Si `approvalEnabled` es `false` en el tenant, las acciones que requieren visto bueno **nunca se ejecutan**—no corren
  sin aprobación.
- Un visto bueno vale solo para esa oferta exacta. Si cambia el precio o una condición, Jarvix vuelve a preguntar. Los
  límites previos (como `"Hasta MX$13,000"`) solo cierran sin volver a preguntar cuando la capability
  [Negotiation](./capabilities-catalog.md#negotiation) está activada.
- Quien dio un visto bueno puede retirarlo (`WITHDRAWN`) antes de que la acción se ejecute.

## Horarios de contacto y urgencia

Por defecto (`validOutsideHours: false`), Jarvix solo inicia contacto dentro de las `contactHours` del tenant. Usar
`validOutsideHours: true` solo se permite cuando `urgency` es `HIGH` o `EMERGENCY`.

## Cambiar, cancelar y cerrar el trabajo

- **Cambiar en curso:** `PATCH /v1/tenants/{externalTenantId}/requests/{externalRequestId}` actualiza campos como
  `goal`, `people`, `groups`, `files`, `approver`, `deadline`, `capabilitySettings` o `resultSchema`.
- **Cancelar:** `POST /v1/tenants/{externalTenantId}/requests/{externalRequestId}/cancel` cierra el trabajo como
  `CANCELLED` y envía un mensaje breve a quienes ya fueron contactados avisando que ya no hace falta. Envía siempre un
  cuerpo JSON—incluso `{}`—con `Content-Type: application/json` (`reason` es opcional); sin cuerpo devuelve `400`.
- **Confirmación de la app:** Usa `needsApplicationConfirmation: true` si tu app debe confirmar el cierre. Jarvix emite
  `CONFIRMATION_REQUESTED` y tu app responde en `POST /v1/tenants/{externalTenantId}/work/{workId}/confirm`.
- **Resultado estructurado:** Al cerrar, `WORK_CLOSED` entrega `outcome.result` (`RESOLVED`, `FAILED` o `CANCELLED`),
  `outcome.summary`, `outcome.data` (con la forma de `resultSchema`, incluidos datos parciales si falla),
  `outcome.failureReason` (en `FAILED`) y `outcome.evidence` (`REQUESTER_CONFIRMATION`, `PARTICIPANT_CONFIRMATION` u
  `OBSERVED_RESULT`).

## Siguientes pasos

- Procesa `WORK_CLOSED` y `APPROVAL_REQUESTED` en [Webhooks](./webhooks.md).
- Consulta todos los endpoints en la [Referencia de la API](./api-reference.md).
