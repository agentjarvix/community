---
id: quickstart
title: Inicio rápido
description: Configura tus credenciales, crea un tenant y un agente, conecta un canal, envía tu primer pedido y verifica el webhook.
kind: tutorial
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/es/docs/quickstart/
---

# Inicio rápido

Sigue estos pasos para pasar de configurar tus credenciales a recibir tu primer evento firmado `WORK_CLOSED`.

Qué dirección usar (`$JARVIX_URL` en los ejemplos es la dirección que te corresponde):

- **Con la clave de una app, o desde una página con el Web Channel:** `https://api.agentjarvix.com`. La clave de una app
  alcanza las rutas bajo `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/`. Una página alcanza `/web/v1/` con
  el acceso de una persona.
- **Como plataforma:** la dirección que recibes de nosotros. Todas las demás rutas `/v1/` funcionan únicamente allí.

Si usas un agente de código (Claude Code, Grok Build / Cursor, Codex o Lovable), también puedes empezar con la
[configuración en un prompt](./coding-agent-skill.md).

## 1. Configura tus credenciales

Crea tu cuenta en [agentjarvix.com](https://agentjarvix.com/es/desarrolladores) para recibir tus credenciales:

- **Credencial de plataforma o clave de app (`JARVIX_TOKEN`):** pasa la clave de una app conectada directamente en
  `Authorization: Bearer $JARVIX_TOKEN` en la API REST, MCP y A2A, o autentícate como plataforma intercambiando tus
  credenciales OAuth 2.0 por un JWT Bearer válido por **10 minutos**. Guarda las claves solo en servidores y
  herramientas de desarrollo—nunca en código de navegador o de página. Una clave revocada deja de funcionar al instante.
- **Secreto de firma del webhook (`JARVIX_WEBHOOK_SECRET`):** en formato Standard Webhooks, usado para verificar los
  avisos firmados entregados en tu URL HTTPS.

Todas las rutas `/v1/*` usan `Authorization: Bearer $JARVIX_TOKEN`. Las credenciales de plataforma administran tenants,
agentes y apps conectadas; la clave de una app conectada llega solo a los agentes de su tenant a los que recibió acceso.

## 2. Crea un tenant y un agente

Un **tenant** representa a un cliente de tu plataforma, y un **agente** es quien habla con las personas para ese tenant.
Con la credencial de plataforma, crea primero el tenant:

```bash
curl -X POST "$JARVIX_URL/v1/tenants" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalTenantId": "northside-fitness",
    "name": "Northside Fitness"
  }'
```

A continuación, crea un agente para ese tenant (los agentes nuevos nacen en `SETUP` con `answers: "NAMED"` por defecto)
y actívalo con `leaveSetup: true` y `open: true`. Activa la capability `negotiation` para que el paso 4 pueda enviar
`capabilitySettings.negotiation`:

```bash
curl -X POST "$JARVIX_URL/v1/tenants/northside-fitness/agents" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalTenantId": "northside-fitness",
    "externalAgentId": "front-desk",
    "name": "Recepción Northside",
    "timeZone": "America/Mexico_City",
    "locale": "es-MX",
    "answers": "ANYONE",
    "contactHours": [
      { "weekdays": [1, 2, 3, 4, 5], "start": "08:00", "end": "20:00" },
      { "weekdays": [6], "start": "08:00", "end": "12:00" }
    ],
    "capabilities": {
      "negotiation": { "enabled": true }
    }
  }'

curl -X PATCH "$JARVIX_URL/v1/tenants/northside-fitness/agents/front-desk" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalTenantId": "northside-fitness",
    "externalAgentId": "front-desk",
    "leaveSetup": true,
    "open": true
  }'
```

Consulta [Tenants, agentes y apps](./tenants.md) para claves de apps conectadas, Base de Conocimiento, Sitios, Ayuda del
Equipo y todas las opciones del agente.

## 3. Conecta un canal

Conecta el canal del agente—vincula un número de WhatsApp mediante
`PUT /v1/tenants/{externalTenantId}/agents/{externalAgentId}/number` (con el código QR o código de vinculación
devuelto) o emite un token de conversación de 10 minutos del Web Channel con
`POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/web/accesses` para conversar en tu propio sitio. Consulta
[Canales](./channels.md) para vinculación, sesiones y streams del Web Channel.

## 4. Envía un objetivo

Envía un pedido a `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests` con `externalTenantId`,
`externalAgentId`, `goal`, `onBehalfOf`, `approver`, `deadline` y un `resultSchema` que describa los datos estructurados
que quieres recibir. La primera vez que nombres a una persona, incluye `addresses`; `approver` acepta solo el ID de
alguien ya conocido o nombrado en el mismo pedido. Pasa contactos candidatos en `people` (o deja que el agente descubra
proveedores mediante un service conectado como `providers`):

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

La respuesta devuelve `{ work: [...], next: null }`. Reenviar el mismo `externalRequestId` al mismo agente devuelve el
trabajo existente sin duplicarlo. Consulta [Pedidos y trabajo](./requests-and-work.md) para mandatos, aprobaciones,
cambios y cancelación.

## 5. Verifica y procesa el webhook

Instala `@agentjarvix/sdk` versión `0.7.0` (`npm install @agentjarvix/sdk@0.7.0`; requiere Node.js 26.15.1 o superior,
módulos ES; otros entornos pueden usar cualquier librería Standard Webhooks). Verifica cada evento entrante sobre el
**cuerpo crudo de la petición** antes de parsear el JSON, valídalo con `ReceivedOutboxEventSchema`, deduplica por
`notice.id` y guarda el evento **antes** de responder `200`. Sube el límite por defecto de 100 KB de Express (por
ejemplo `1mb`), ya que un `413` cierra la entrega sin reintento:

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
        // notice.externalAgentId identifica al agente; notice.payload.approval.waitingFor indica quién da el visto bueno.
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

- [Tenants, agentes y apps](./tenants.md) — conecta apps con claves propias y registra Base de Conocimiento, Sitios y Ayuda del Equipo.
- [Webhooks](./webhooks.md) — cabeceras, calendario de reintentos e historial de 30 días de eventos no entregados.
- [MCP](./mcp.md) y [A2A](./a2a.md) — integra cada agente con un stack de IA existente.
- [Capabilities](./capabilities-overview.md) — activa capabilities del núcleo o registra las tuyas.
- [Pide a Jarvix desde tu agente de código](./coding-agent-skill.md#pide-a-jarvix-desde-tu-agente-de-código) — un
  bloque para tu `AGENTS.md` o `CLAUDE.md`, para que tu agente de código abra pedidos y reportes de bug.
