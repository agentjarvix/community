---
id: webhooks
title: Webhooks
description: Recibe eventos firmados Standard Webhooks como WORK_CLOSED y APPROVAL_REQUESTED, verifica firmas y consulta eventos pendientes.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/es/docs/webhooks/
---

# Webhooks

Jarvix entrega avisos firmados en el endpoint de webhook de tu plataforma o app conectada en el formato abierto
**Standard Webhooks**. Los eventos de trabajo llegan en orden dentro de cada trabajo, se reintentan automáticamente si
tu servidor no está disponible y los eventos no entregados permanecen consultables hasta por 30 días.

## Ejemplo de payload `WORK_CLOSED`

```json
{
  "id": "019420a0-4e18-7a21-8c34-9b1f0d2e3c45",
  "event": "WORK_CLOSED",
  "externalTenantId": "northside-fitness",
  "externalAgentId": "front-desk",
  "workId": "0193f1a2-7c4e-7b1d-9a5e-3f2b8c6d4e10",
  "externalRequestId": "storefront-painting",
  "sequence": 4,
  "createdAt": "2027-01-01T14:20:00.000Z",
  "payload": {
    "forWhom": {
      "person": { "externalPersonId": "gym-owner" }
    },
    "work": {
      "workId": "0193f1a2-7c4e-7b1d-9a5e-3f2b8c6d4e10",
      "externalRequestId": "storefront-painting",
      "kind": "OBJECTIVE",
      "status": "CLOSED",
      "waitingFor": null,
      "goal": "Conseguir tres presupuestos para pintar la fachada antes del viernes",
      "mergedIntoWorkId": null,
      "participants": [],
      "approvals": [],
      "outcome": {
        "result": "RESOLVED",
        "summary": "Se reunieron tres presupuestos de pintura.",
        "evidence": "PARTICIPANT_CONFIRMATION",
        "data": {
          "quotes": [
            { "provider": "Brightline Painting", "price": 2400, "startDate": "2027-01-04" },
            { "provider": "Hudson Coatings", "price": 2850, "startDate": "2027-01-06" },
            { "provider": "Main Street Painters", "price": 2990, "startDate": "2027-01-11" }
          ]
        }
      }
    }
  }
}
```

Cada sobre incluye `id` (UUIDv7), `externalTenantId`, `externalAgentId` (presente en todo evento de trabajo y de agente;
omitido solo en `APP_TRIED`), `workId` (UUIDv7 en eventos de trabajo; `null` en los demás), `externalRequestId` (`null`
cuando comenzó en chat o fuera de un trabajo), `sequence` (entero creciente por trabajo; `null` fuera de un trabajo) y
`createdAt` (timestamp ISO en UTC).

Una app conectada recibe avisos de los trabajos que solicitó en sus agentes autorizados—y, cuando su permiso incluye
`receivesUnrequested: true`, también de los trabajos y preguntas iniciados en chat sin pedido de app. La plataforma
recibe los avisos de los agentes de sus tenants.

## Verificar firmas con `@agentjarvix/sdk/webhook`

Instala `@agentjarvix/sdk` (`npm install @agentjarvix/sdk@0.6.0`, Node.js 26.15.1 o superior, módulos ES). Verifica
siempre la firma sobre el **cuerpo crudo de la petición** antes de parsear el JSON y luego valida el contenido con
`ReceivedOutboxEventSchema`. `verifyWebhook` lanza `WebhookRefused` ante cargas alteradas o entregas de más de cinco
minutos. En otros lenguajes, usa cualquier librería Standard Webhooks o valida HMAC-SHA256 sobre
`webhook-id + "." + webhook-timestamp + "." + rawBody` con el secreto decodificado en base64 (sin el prefijo `whsec_`).
Guarda el evento **antes** de responder `200` y sube el límite por defecto de 100 KB de Express (por ejemplo `1mb`), ya
que un `413` cierra la entrega sin reintento.

```ts
import { ReceivedOutboxEventSchema } from "@agentjarvix/sdk/contract";
import { verifyWebhook } from "@agentjarvix/sdk/webhook";

const secret = process.env.JARVIX_WEBHOOK_SECRET;
if (!secret) throw new Error("Missing JARVIX_WEBHOOK_SECRET");

// Standard Webhooks: verifica la firma contra el cuerpo crudo antes de parsear el JSON.
app.post(
  "/webhooks/jarvix",
  express.text({ type: "application/json", limit: "1mb" }),
  async (req, res) => {
    const notice = ReceivedOutboxEventSchema.parse(
      verifyWebhook({
        headers: Object.fromEntries(
          Object.entries(req.headers).map(([name, value]) => [name, String(value)]),
        ),
        body: req.body,
        secret,
      }),
    );
    // El mismo evento puede llegar dos veces: guarda y deduplica por notice.id antes de responder 200.
    await recordNoticeIfNew(notice);

    switch (notice.event) {
      case "APPROVAL_REQUESTED":
        // notice.externalAgentId nombra al agente; notice.payload.approval.waitingFor indica quién da el visto bueno.
        break;
      case "WORK_CLOSED": {
        // También llega cuando el trabajo falla o se cancela.
        const { outcome } = notice.payload.work;
        if (outcome?.result === "RESOLVED") await saveQuotes(notice.workId, outcome.data);
        break;
      }
    }

    res.sendStatus(200);
  },
);
```

## Cabeceras y rotación de secreto

Cada entrega incluye tres cabeceras Standard Webhooks:

- `webhook-id` — el `id` del evento, idéntico en todos los reintentos.
- `webhook-timestamp` — timestamp Unix en segundos de este intento.
- `webhook-signature` — una o más firmas separadas por espacio (dos durante la rotación del secreto de una app conectada
  con `POST /v1/tenants/{externalTenantId}/apps/{appId}/webhook-secret/replace` y `daysTogether`: `1`, `7` o `30`).

Los secretos tienen entre 24 y 64 bytes en base64, con o sin el prefijo `whsec_`.

## Orden, reintentos y eventos no entregados

- **Orden:** Los eventos de un mismo `workId` llevan un `sequence` creciente y se entregan en orden. Pueden aparecer
  saltos en `sequence` cuando se borra a una persona (se eliminan los eventos sobre ella). Los eventos de agente y de
  app (como `PERSON_ERASED` o `APP_TRIED`) tienen `sequence: null` y nunca bloquean a los de trabajo.
- **Reglas de entrega y reintentos:** La URL debe ser HTTPS pública, no se siguen redirecciones, cada intento expira a
  los **15 segundos** y solo `2xx` cuenta como entregado. Un `4xx` distinto de `408` o `429` es **definitivo** sin
  reintento (el evento sigue disponible en `GET .../events`). Ante fallos reintentables (`5xx`, `408`, `429` o
  timeout), Jarvix realiza **8 intentos durante unas 28 horas**: inmediato, y luego tras `5 s`, `5 min`, `30 min`,
  `2 h`, `5 h`, `10 h` y `10 h`.
- **Idempotencia:** La entrega al menos una vez implica que un evento puede llegar dos veces. Guarda y deduplica por
  `notice.id` antes de devolver `200`.
- **Recuperación de eventos no entregados:** `GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/events`
  (`workId` y cursor `after` opcionales; también cuando una app configura `webhookUrl: null` para consultar sus avisos)
  devuelve **únicamente eventos no entregados**, conservados hasta **30 días** (o el `retentionDays` del agente, si es
  menor). La plataforma también puede probar el webhook de una app conectada (`POST .../apps/{appId}/try`), revisar los
  avisos recientes sin texto de conversación (`GET .../apps/{appId}/notices`) y reintentar fallos
  (`POST .../apps/{appId}/notices/retry`).

## Siguientes pasos

- Revisa los 23 tipos de evento y sus payloads en la [Referencia de eventos](./events-reference.md).
- Conecta por [MCP](./mcp.md) o [A2A](./a2a.md) para combinar webhooks con protocolos de agentes.
