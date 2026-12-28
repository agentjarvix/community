---
id: webhooks
title: Webhooks
description: Recibe avisos firmados con Standard Webhooks (WORK_CLOSED, APPROVAL_REQUESTED), verifica firmas y recupera eventos perdidos.
kind: guide
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/es/docs/webhooks/
---

# Webhooks

Jarvix entrega avisos firmados al endpoint de webhook de tu aplicación en el formato abierto **Standard Webhooks**. Los
eventos de un mismo trabajo llegan en orden, se reintentan automáticamente si tu servidor cae y los eventos no
entregados permanecen disponibles para consulta durante 30 días.

## Ejemplo de payload `WORK_CLOSED`

```json
{
  "event": "WORK_CLOSED",
  "workId": "0193f1a2-7c4e-7b1d-9a5e-3f2b8c6d4e10",
  "payload": {
    "work": {
      "status": "CLOSED",
      "outcome": {
        "result": "RESOLVED",
        "evidence": { "type": "PARTICIPANT_CONFIRMATION" },
        "data": {
          "quotes": [
            { "provider": "Pinturas Hernández", "price": 10400, "startDate": "2027-01-04" },
            { "provider": "Color y Forma", "price": 12350, "startDate": "2027-01-06" },
            { "provider": "Fachada Nueva", "price": 12950, "startDate": "2027-01-11" }
          ]
        }
      }
    }
  }
}
```

Cada sobre de evento también incluye `id` (UUIDv7), `externalTenantId`, `externalRequestId` (`null` si empezó en un
chat o en eventos de tenant), `sequence` (creciente dentro del trabajo; `null` en eventos de tenant) y `createdAt`
(marca temporal UTC ISO).

## Verificar firmas con `@agentjarvix/sdk/webhook`

Instala el SDK con `npm install @agentjarvix/sdk` (requiere Node.js 26.15.1 o superior, ES modules). Verifica siempre
la firma contra el **cuerpo sin procesar** antes de analizar el JSON y valida la carga verificada con
`ReceivedOutboxEventSchema`. `verifyWebhook` lanza `WebhookRefused` ante cargas alteradas y entregas con más de cinco
minutos de antigüedad. En otros lenguajes o entornos, usa cualquier biblioteca de Standard Webhooks o verifica el
HMAC-SHA256 directamente sobre `webhook-id + "." + webhook-timestamp + "." + rawBody` usando el secreto decodificado de
base64 (sin el prefijo `whsec_`). Guarda el evento **antes** de responder `200` y aumenta el límite por defecto de
100 KB de Express (por ejemplo `1mb`), ya que un `413` se trata como definitivo sin reintento.

```ts
import { ReceivedOutboxEventSchema } from "@agentjarvix/sdk/contract";
import { verifyWebhook } from "@agentjarvix/sdk/webhook";

const secret = process.env.JARVIX_WEBHOOK_SECRET;
if (!secret) throw new Error("Missing JARVIX_WEBHOOK_SECRET");

// Standard Webhooks: verifica la firma con el cuerpo sin procesar, antes de leer el JSON.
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
    // El mismo aviso puede llegar dos veces: guarda y deduplica por notice.id antes de responder 200.
    await recordNoticeIfNew(notice);

    switch (notice.event) {
      case "APPROVAL_REQUESTED":
        // notice.payload.approval.waitingFor dice de quién espera Jarvix el visto bueno.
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

## Cabeceras y rotación de secretos

Cada intento incluye tres cabeceras Standard Webhooks:

- `webhook-id` — el `id` del evento, igual en cada reintento.
- `webhook-timestamp` — timestamp Unix en segundos del intento actual.
- `webhook-signature` — una o más firmas separadas por espacio (dos durante una rotación de secreto).

Los secretos tienen entre 24 y 64 bytes en base64, con o sin el prefijo `whsec_`.

## Orden, reintentos y eventos no entregados

- **Orden:** Los eventos de un mismo `workId` llevan un `sequence` creciente y llegan en orden. Pueden existir saltos
  en `sequence` cuando se borra a una persona (se eliminan los eventos sobre ella). Los eventos de tenant (como
  `PERSON_ERASED`) tienen `sequence: null` y nunca retienen eventos de trabajo.
- **Reglas de entrega y reintentos:** La URL de webhook debe ser HTTPS pública, no se siguen redirecciones, cada
  intento agota el tiempo a los **15 segundos** y solo `2xx` cuenta como entregado. Cualquier `4xx` distinto de `408` o
  `429` es **definitivo**, sin reintento (el evento sigue disponible en `GET /events`). Para fallos reintentables
  (`5xx`, `408`, `429` o timeout), Jarvix realiza **8 intentos en unas 28 horas**: inmediato, y luego tras `5 s`,
  `5 min`, `30 min`, `2 h`, `5 h`, `10 h` y `10 h`.
- **Idempotencia:** Como la entrega es al menos una vez, el mismo evento puede llegar dos veces. Guarda y deduplica por
  `notice.id` antes de responder `200`.
- **Consulta de eventos no entregados:** `GET /v1/tenants/{externalTenantId}/events` (filtros opcionales `workId` y
  cursor `after`) devuelve **solo los eventos que no fueron entregados**, conservados hasta **30 días** (o el
  `retentionDays` del tenant, si es menor). Los eventos ya entregados no aparecen en este endpoint.

## Siguientes pasos

- Consulta los 17 tipos de eventos en la [Referencia de eventos](./events-reference.md).
- Revisa [MCP](./mcp.md) y [A2A](./a2a.md) para combinar webhooks con protocolos de agentes.
