---
id: mcp
title: MCP
description: Conecta un cliente de IA al servidor MCP de cada agente en Jarvix y expón las herramientas MCP de tu plataforma con cabeceras verificadas.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/es/docs/mcp/
---

# MCP

Jarvix soporta el **Model Context Protocol (MCP)** en ambas direcciones: tu cliente de IA puede llamar a cualquier
agente en Jarvix como un servidor MCP por agente (sirviendo las revisiones `2026-07-28` y `2025-11-25` en la misma
dirección), y Jarvix puede llamar a los servidores MCP de tu plataforma (y a los
[Jarvix Services](./services-overview.md)) para leer datos y ejecutar acciones aprobadas.

## Llamar a un agente por MCP

Cada agente expone un endpoint MCP Streamable HTTP sin estado (`POST`) en
`$JARVIX_URL/v1/tenants/{externalTenantId}/agents/{externalAgentId}/mcp` (`https://api.agentjarvix.com` con la clave de
una app conectada, o la dirección de tu plataforma como plataforma):

```json
{
  "mcpServers": {
    "jarvix": {
      "url": "${JARVIX_URL}/v1/tenants/northside-fitness/agents/front-desk/mcp",
      "headers": { "Authorization": "Bearer ${JARVIX_TOKEN}" }
    }
  }
}
```

Para `JARVIX_TOKEN`, puedes pegar la **clave** de una app conectada directamente en `Authorization: Bearer` (siempre que
la app tenga permiso para `{externalAgentId}`) o usar un JWT Bearer OAuth 2.0 de **10 minutos**. Usa las claves solo en
servidores y herramientas—nunca en código de navegador o página. Una clave revocada deja de funcionar al instante.

El trabajo abierto por MCP comparte los mismos estados `OPEN`/`CLOSED` y avisos firmados por webhook que REST y A2A.
Como la URL ya identifica `{externalTenantId}` y `{externalAgentId}`, los esquemas de las herramientas MCP omiten esos
dos campos automáticamente. La administración de tenants, apps, agentes, personas y grupos permanece en la API REST.

Ambas revisiones MCP (`2026-07-28` y `2025-11-25`) usan la misma dirección y credencial Bearer. Tu biblioteca cliente
elige la revisión—sin configurar nada en el Runtime—y ambas reciben las mismas diez herramientas, resultados JSON y
códigos de error. Los [Jarvix Services](./services-overview.md) también sirven ambas revisiones en la misma dirección.
Solo se acepta `POST`; cualquier otro método HTTP devuelve `405` con `Allow: POST`. Los archivos no viajan por MCP:
súbelos con `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/files` y pasa solo el `fileId` en tu pedido.

### Herramientas MCP disponibles

Las diez herramientas devuelven los mismos JSONs y rechazos que las rutas REST equivalentes:

| Herramienta | Descripción |
| --- | --- |
| `send_request` | Envía un `OBJECTIVE`, `CONVERSATION`, `FACT` o `MESSAGE` (dentro de `request`). Idempotente por `externalRequestId`. |
| `change_request` | Actualiza un pedido abierto en curso (solo lo que cambia; listas reemplazan, `null` elimina). |
| `cancel_request` | Cancela el trabajo abierto de un pedido y avisa a los participantes ya contactados. |
| `answer_question` | Responde a un `QUESTION_ASKED` (dentro de `answer`, o `{ "unknown": true }` para preguntar al equipo del tenant). |
| `name_approver` | Define o reemplaza quién da un visto bueno pendiente de `APPROVAL_REQUESTED`. |
| `confirm_objective` | Confirma o rechaza el resultado de `CONFIRMATION_REQUESTED` (dentro de `confirmation`). |
| `finish_or_cancel_work` | Liquida el trabajo abierto (`FINISH` o `CANCEL`, opcionalmente filtrado por `capability`). |
| `get_work` | Lee un trabajo (abierto o cerrado) con participantes, aprobaciones y resultado. |
| `list_work` | Lista el trabajo en curso del agente, opcionalmente filtrado por `capability`. |
| `list_outbox_events` | Lista eventos de webhook no entregados guardados para el agente. |

### Manejo de errores en MCP

Revisa siempre el **código de error**, nunca el texto:

- **Rechazos de herramienta:** se devuelven como resultado con `isError: true`, donde el texto contiene el mismo JSON de
  rechazo de la API REST. Inspecciona el campo `error` (como `"invalid_request"` o `"unknown_work"`), nunca `message`.
- **Errores de protocolo MCP:** revisa el código numérico JSON-RPC—`-32602` para herramienta desconocida y `-32603` para
  fallo interno del Runtime.
- **Agente desconocido (`404`):** ambas revisiones reciben HTTP `404` con `{"error":"unknown_agent"}` cuando el tenant o
  agente no existe (o `403` `{"error":"only_platform"}` cuando una app conectada no tiene permiso para ese agente). El
  cliente oficial fijado a `2026-07-28` muestra su propio texto `"Version negotiation failed"`—otra razón para revisar el
  código HTTP/error y nunca el texto.

## Dejar que Jarvix llame a las herramientas MCP de tu plataforma

El servidor MCP de tu plataforma no es una capability—los agentes del Runtime usan sus herramientas en los tenants de tu
plataforma (en todos los agentes, en agentes elegidos o en los que lo activen bajo `services`) para revisar agendas,
emitir cobros o consultar datos en vivo. Tu plataforma declara qué acciones son libres o requieren visto bueno con
`PUT /v1/actions` cada vez que arranca (toda acción no declarada requiere visto bueno).

La URL y el alcance de tu servidor MCP se configuran en el **registro de tu plataforma** (no existe ruta REST para
registrarlo o cambiarlo). Compártela durante el onboarding o escribe a
[contact@agentjarvix.com](mailto:contact@agentjarvix.com) para actualizarla. Si un servidor se registra como **público**
(sin clave, como un servidor público de documentación), el Runtime envía solo la llamada de la herramienta—sin
`Authorization` ni cabeceras `x-jarvix-*`—y continúa las conversaciones sin sus herramientas si no responde.

En cada llamada a un servidor MCP autenticado, **Jarvix Runtime completa las cabeceras de contexto—nunca el modelo**:

| Cabecera | Significado |
| --- | --- |
| `x-jarvix-platform` | Nombre verificado de la plataforma. |
| `x-jarvix-tenant` | `externalTenantId` del tenant. |
| `x-jarvix-agent` | `externalAgentId` del agente (obligatorio en ejecuciones de agente con `readServiceCaller`; opcional en rutas exclusivas de plataforma con `readPlatformCaller`). |
| `x-jarvix-person` | `externalPersonId` de la persona, o `personId` del Runtime si no tiene ID externo. |
| `x-jarvix-runtime-person` | `personId` interno del Runtime (UUIDv7), enviado en toda llamada con persona—siempre el ID del Runtime, aunque `x-jarvix-person` lleve tu `externalPersonId`. |
| `x-jarvix-time-zone` | Zona horaria IANA de la persona (o del agente cuando no se conoce la de la persona). |
| `x-jarvix-person-groups` | IDs de los grupos de la persona separados por comas en chat privado (hasta 256 IDs). |
| `x-jarvix-runtime-person-groups` | IDs internos de los grupos de la persona en el Runtime (UUIDv7), separados por comas en una ejecución `CONVERSATION` privada (hasta 256 IDs). |
| `x-jarvix-group` | ID del grupo cuando la llamada nace en una conversación grupal. |
| `x-jarvix-runtime-group` | ID interno del grupo en el Runtime (UUIDv7) cuando una ejecución `CONVERSATION` nace en un chat grupal. |
| `x-jarvix-group-members` | IDs de los miembros del grupo separados por comas (hasta 256 IDs). |
| `x-jarvix-run` | Tipo de ejecución actual (`CONVERSATION`, `WORK`, `COMPOSITION` o `CAPTURE`). |
| `x-jarvix-work` | `workId` actual (UUIDv7), cuando está dentro de un trabajo. |
| `x-jarvix-message` | ID del mensaje (UUIDv7) que despertó la ejecución. |
| `x-jarvix-context-id` | El `id` del contexto de página del Web Channel enviado con el mensaje respondido. Verifica que la persona tenga permiso para ver lo que nombra. |
| `x-jarvix-agent-access` | Vale `true` solo en chat privado con alguien incluido en `agentDataPeople` del agente. |

Los valores viajan con percent-encoding. **Verifica quién llama antes de leer cualquier cabecera `x-jarvix-*`:** en cada
llamada autenticada, Jarvix Runtime envía un JWT Bearer OAuth 2.0 en `Authorization: Bearer <token>`. Comprueba primero
ese JWT contra el JWKS del proveedor OAuth (`RS256`, `ES256` o `PS256`), validando `iss`, `aud`, `exp` y `client_id`, y
responde `401` si falta o es inválido. Solo acepta que `x-jarvix-platform` nombre a otra plataforma cuando el JWT
verificado pertenezca a Jarvix Runtime; de lo contrario, vincula la llamada al `platformId` del propio token.

En las cabeceras de lista (`x-jarvix-person-groups`, `x-jarvix-runtime-person-groups` y `x-jarvix-group-members`), cada
ID se codifica por separado antes de unirse con comas, por lo que un ID puede incluir `%2C`. Siempre **divide primero
por `,` y luego decodifica cada elemento** con `decodeURIComponent` (una cabecera vacía `""` significa lista vacía `[]`;
si no viene, no se envió lista).

En Node.js 26.15.1+, instala `@agentjarvix/sdk` (`npm install @agentjarvix/sdk@0.7.0`) y usa `createAccessVerifier` y
`readServiceCaller` de `@agentjarvix/sdk/access` (`readPlatformCaller` en rutas llamadas solo por código de la
plataforma para todo el tenant):

```ts
import {
  AccessKeysUnavailable,
  AccessRefused,
  CallerHeaderInvalid,
  CallerRefused,
  createAccessVerifier,
  readServiceCaller,
  type ServiceCaller,
} from "@agentjarvix/sdk/access";

const verify = createAccessVerifier({
  issuer: process.env.OAUTH_ISSUER!,
  audience: process.env.MCP_AUDIENCE!,
  jwksUri: process.env.OAUTH_JWKS_URI!,
});

async function authenticateMcpCall(request: Request): Promise<ServiceCaller | Response> {
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return new Response("Unauthorized", { status: 401 });

  let platformId: string;
  try {
    platformId = await verify(auth.slice(7));
  } catch (error) {
    if (error instanceof AccessRefused) return new Response("Unauthorized", { status: 401 });
    if (error instanceof AccessKeysUnavailable) return new Response("Service Unavailable", { status: 503 });
    throw error;
  }

  try {
    // Solo confía en x-jarvix-platform para otra plataforma cuando el JWT verificado sea de Jarvix Runtime.
    return readServiceCaller(request.headers, {
      platformId,
      trusted: platformId === process.env.JARVIX_RUNTIME_CLIENT_ID,
    });
  } catch (error) {
    if (error instanceof CallerRefused) return new Response("Forbidden", { status: 403 });
    if (error instanceof CallerHeaderInvalid) return new Response("Bad Request", { status: 400 });
    throw error;
  }
}
```

En el Web Channel, una herramienta MCP tuya también puede devolver una `ProposedAction` (`ProposedActionSchema` en
`@agentjarvix/sdk/contract`) dentro de `action` en su contenido estructurado—indicando una ruta propia de tu app
(`POST`/`PUT`/`PATCH`/`DELETE`), `body` opcional y `changes` (`{ label, before, after }`)—para que la página muestre un
botón de confirmación que se ejecuta con la sesión de la propia persona sin que el modelo escriba nada de ello.

## Pasar archivos sin pasar por el modelo

Recibos, PDFs y hojas de cálculo viajan entre Jarvix Runtime y los servidores MCP como recursos de archivo MCP
(`@agentjarvix/sdk/mcp`; consulta el [README de `jarvix-sdk`](https://github.com/agentjarvix/jarvix-sdk#readme) para sus
dependencias opcionales), de modo que los bytes nunca pasan por el modelo de lenguaje.

## Siguientes pasos

- Delega trabajo desde un agente existente con [A2A](./a2a.md).
- Explora los servicios MCP multi-tenant listos para usar en [Services](./services-overview.md).
