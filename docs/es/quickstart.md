---
id: quickstart
title: Guía rápida
description: Crea tu cuenta, configura tu clave de aplicación, crea un tenant, conecta un canal, manda tu primer pedido y verifica el webhook.
kind: tutorial
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/es/docs/quickstart/
---

# Guía rápida

Sigue estos pasos para ir desde crear tu cuenta hasta recibir tu primer evento firmado `WORK_CLOSED` desde
`https://api.agentjarvix.com`.

Si usas un agente de código (Claude Code, Grok Build / Cursor, Codex o Lovable), también puedes empezar con la
[configuración en un prompt](./coding-agent-skill.md).

## 1. Crea tu cuenta

Crea tu cuenta en [agentjarvix.com](https://agentjarvix.com/es/desarrolladores) para recibir las credenciales de tu
aplicación:

- Tu **clave de aplicación** (úsala directamente como `JARVIX_TOKEN` en `Authorization: Bearer $JARVIX_TOKEN` en la API
  REST, en MCP y en A2A). Usa la clave solo en servidores y herramientas—nunca en el código de una página en el
  navegador. Una clave revocada deja de funcionar en hasta 10 minutos.
- Si prefieres accesos de corta duración, también puedes cambiar la clave en el endpoint OAuth 2.0 por un token Bearer
  JWT válido por **10 minutos** y renovarlo antes de vencer.
- El secreto de firma de webhooks (`JARVIX_WEBHOOK_SECRET`, en formato Standard Webhooks) y la configuración de destino.

Todas las llamadas a `/v1/*` autentican con `Authorization: Bearer $JARVIX_TOKEN`, limitado únicamente a los tenants de
tu aplicación.

## 2. Crea tu primer tenant

Cada cliente de tu app es un tenant aislado, con sus propios contactos, conversaciones, memoria y configuración. Activa
la capability `negotiation` en el tenant para que el paso 4 pueda enviar `capabilitySettings.negotiation`:

```bash
curl -X POST https://api.agentjarvix.com/v1/tenants \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalTenantId": "gimnasio-movimiento",
    "name": "Gimnasio Movimiento",
    "timeZone": "America/Mexico_City",
    "locale": "es-MX",
    "contactHours": [
      { "weekdays": [1, 2, 3, 4, 5], "start": "08:00", "end": "20:00" },
      { "weekdays": [6], "start": "08:00", "end": "12:00" }
    ],
    "capabilities": {
      "negotiation": { "enabled": true }
    }
  }'
```

Consulta [Clientes (tenants)](./tenants.md) para ver todas las opciones, incluidas personalidad, grupos y capabilities.

## 3. Conecta un canal

Conecta el canal del tenant—WhatsApp (oficial o Web), Telegram, Microsoft Teams, Slack o Discord—como parte de la
configuración del tenant. En WhatsApp Web, vincula el número con un código QR o un código de vinculación; en WhatsApp
oficial y en los canales de bot, conecta con las credenciales del canal. Consulta [Canales](./channels.md) para ver
cómo funcionan la vinculación y las sesiones.

## 4. Manda un objetivo

Envía un pedido con `goal`, `onBehalfOf`, `approver`, `deadline` y el `resultSchema` que describe los datos
estructurados que quieres recibir. La primera vez que nombres a una persona debes incluir `addresses`; `approver` solo
acepta el ID de alguien ya conocido o declarado en el mismo pedido. Como este ejemplo omite `people`, encontrar
pintores requiere un service conectado (como `providers`), o puedes listar los contactos en `people`:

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

El cuerpo de respuesta es `{ work: [...], next: null }`. Volver a enviar el mismo `externalRequestId` devuelve el mismo
trabajo sin duplicarlo. Consulta [Pedidos y trabajo](./requests-and-work.md) para mandato, aprobaciones, cambios y
cancelación.

## 5. Verifica y procesa el webhook

Instala el SDK con `npm install @agentjarvix/sdk` (requiere Node.js 26.15.1 o superior, ES modules; otros entornos
pueden usar cualquier biblioteca de Standard Webhooks). Verifica cada aviso recibido con el **cuerpo sin procesar**
antes de leer el JSON, analízalo con `ReceivedOutboxEventSchema`, descarta duplicados usando `notice.id` y guarda el
evento **antes** de responder `200`. Aumenta el límite por defecto de 100 KB de Express (por ejemplo `1mb`), ya que un
`413` se considera definitivo sin reintento:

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

## Siguientes pasos

- [Webhooks](./webhooks.md) — cabeceras, reintentos e historial de 30 días.
- [MCP](./mcp.md) y [A2A](./a2a.md) — integra Jarvix con un agente de IA que ya tienes.
- [Capabilities](./capabilities-overview.md) — activa capabilities del núcleo o registra la tuya.
- [Pide a Jarvix desde tu agente de código](./coding-agent-skill.md#pide-a-jarvix-desde-tu-agente-de-código) — un
  bloque para tu `AGENTS.md` o `CLAUDE.md`, para que tu agente de código abra pedidos y reportes de bug.
