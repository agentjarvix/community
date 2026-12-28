---
id: mcp
title: MCP
description: Conecta un agente al servidor MCP de cada tenant en Jarvix y expone las herramientas MCP de tu app con cabeceras verificadas.
kind: guide
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/es/docs/mcp/
---

# MCP

Jarvix admite el **Model Context Protocol (MCP)** en ambas direcciones: tu agente puede llamar a Jarvix como servidor
MCP por tenant (sirviendo las revisiones MCP `2026-07-28` y `2025-11-25` en la misma dirección), y Jarvix puede llamar
al servidor MCP de tu aplicación (y a los [Jarvix Services](./services-overview.md)) para consultar datos y ejecutar
acciones aprobadas.

## Llamar a Jarvix por MCP

Cada tenant expone un endpoint MCP Streamable HTTP sin estado (`POST`) en
`https://api.agentjarvix.com/v1/tenants/{externalTenantId}/mcp`:

```json
{
  "mcpServers": {
    "jarvix": {
      "url": "https://api.agentjarvix.com/v1/tenants/gimnasio-movimiento/mcp",
      "headers": { "Authorization": "Bearer ${JARVIX_TOKEN}" }
    }
  }
}
```

En `JARVIX_TOKEN`, el camino sencillo es copiar y usar la **clave de tu aplicación** directamente en la cabecera
`Authorization: Bearer`. Usa la clave solo en servidores y herramientas—nunca en el código de una página en el
navegador. Una clave revocada deja de funcionar en hasta 10 minutos. Si prefieres accesos cortos, puedes cambiar la
clave en el endpoint OAuth 2.0 por un token Bearer JWT válido por **10 minutos** y renovarlo antes de vencer.

Los trabajos iniciados por MCP comparten exactamente los mismos estados (`OPEN`/`CLOSED`) y avisos firmados de webhook
que REST y A2A. La gestión de tenants, personas y grupos permanece en la API REST.

Ambas revisiones MCP (`2026-07-28` y `2025-11-25`) usan la misma dirección y el mismo acceso Bearer. Tu biblioteca
cliente elige la revisión—no hay nada que configurar en el Runtime—y ambas reciben las mismas diez herramientas,
resultados JSON y códigos de error. Los cuatro [Jarvix Services](./services-overview.md) también sirven ambas revisiones
en la misma dirección. Solo se acepta `POST`; cualquier otro método HTTP devuelve `405` con `Allow: POST`. Una llamada
puede tener hasta 16 MiB (por encima del pedido más grande que acepta el contrato). Los archivos no viajan por MCP:
súbelos mediante `POST /v1/tenants/{externalTenantId}/files` y pasa solo el `fileId` en el pedido.

### Herramientas MCP disponibles

Las diez herramientas devuelven los mismos payloads JSON y rechazos que los endpoints REST equivalentes:

| Herramienta | Descripción |
| --- | --- |
| `send_request` | Envía un `OBJECTIVE`, `CONVERSATION`, `FACT` o `MESSAGE` (dentro de `request`). Idempotente por `externalRequestId`. |
| `change_request` | Modifica un pedido abierto en curso (solo los campos que cambian; las listas reemplazan y `null` elimina). |
| `cancel_request` | Cancela el trabajo abierto de un pedido y avisa a los participantes contactados. |
| `answer_question` | Responde un evento `QUESTION_ASKED` (dentro de `answer`, o `{ "unknown": true }` para preguntar a `team`). |
| `name_approver` | Define o reemplaza a quien da un visto bueno pendiente de `APPROVAL_REQUESTED`. |
| `confirm_objective` | Confirma o rechaza un resultado de `CONFIRMATION_REQUESTED` (dentro de `confirmation`). |
| `finish_or_cancel_work` | Cierra trabajos abiertos (`FINISH` o `CANCEL`, opcionalmente filtrado por `capability`). |
| `get_work` | Lee un trabajo (abierto o cerrado) con participantes, aprobaciones y resultado. |
| `list_work` | Lista los trabajos en curso del tenant, opcionalmente filtrados por `capability`. |
| `list_outbox_events` | Lista eventos de webhook no entregados conservados para el tenant. |

### Manejo de errores MCP

Comprueba siempre el **código de error**, nunca el texto del mensaje:

- **Rechazos de herramienta:** llegan como resultado de herramienta con `isError: true`, cuyo texto contiene el mismo
  JSON de rechazo que la API REST. Inspecciona el campo `error` (por ejemplo `"invalid_request"` o `"unknown_work"`),
  nunca el texto de `message`.
- **Errores de protocolo MCP:** comprueba el código numérico JSON-RPC—`-32602` para herramienta desconocida y `-32603`
  para fallo interno del Runtime. Comprueba el código, nunca el texto.
- **Tenant desconocido (`404`):** ambas revisiones reciben HTTP `404` con `{"error":"unknown_tenant"}`. Cuando el
  cliente MCP oficial está fijado en `2026-07-28`, muestra su propio texto `"Version negotiation failed"` en su lugar—
  otra razón más para comprobar el código de error y nunca el texto.

## Permitir que Jarvix use las herramientas MCP de tu app

El servidor MCP de tu aplicación no es una capability—Jarvix usa sus herramientas en los tenants de tu aplicación (o en
un subconjunto elegido) para consultar calendarios, emitir cobros o leer datos del dominio.

La URL y el alcance de tenants de tu servidor MCP se configuran en el **registro de tu aplicación** (no existe una ruta
REST para darlos de alta). Indícala durante el onboarding o escribe a
[contact@agentjarvix.com](mailto:contact@agentjarvix.com) para actualizarla.

En cada llamada MCP, **Jarvix Runtime completa las cabeceras de contexto, nunca el modelo**:

| Cabecera | Significado |
| --- | --- |
| `x-jarvix-application` | ID verificado de la aplicación. |
| `x-jarvix-tenant` | `externalTenantId` del tenant. |
| `x-jarvix-person` | `externalPersonId` de la persona, o `personId` del Runtime si la persona no tiene `externalPersonId`. |
| `x-jarvix-runtime-person` | Propio `personId` (UUIDv7) del Runtime, enviado en cada llamada de herramienta que tiene persona—siempre el ID del Runtime, incluso cuando `x-jarvix-person` lleva tu `externalPersonId`. |
| `x-jarvix-time-zone` | Zona horaria IANA de la persona, cuando se conoce. |
| `x-jarvix-person-groups` | IDs de grupos de la persona (separados por comas) en un chat privado. |
| `x-jarvix-group` | ID del grupo cuando la llamada proviene de una conversación grupal. |
| `x-jarvix-group-members` | IDs de los miembros del grupo (separados por comas) en una llamada grupal. |
| `x-jarvix-run` | Tipo de ejecución actual (`CONVERSATION`, `WORK`, `COMPOSITION` o `CAPTURE`). |
| `x-jarvix-work` | `workId` actual (UUIDv7), cuando corresponde a un trabajo. |
| `x-jarvix-message` | ID del mensaje que disparó la ejecución (UUIDv7), cuando lo despertó un mensaje. |
| `x-jarvix-tenant-access` | Se envía como `true` solo en chats privados con alguien listado en `tenantDataPeople`. |

Los valores viajan codificados en percent-encoding. **Verifica quién llama antes de leer cualquier cabecera
`x-jarvix-*`:** en cada llamada MCP, Jarvix Runtime envía un JWT Bearer OAuth 2.0 en `Authorization: Bearer <token>`
(obtenido mediante `client_credentials` con una aserción firmada `private_key_jwt` para el `scope` y/o `audience`
configurados de tu servidor). Valida primero ese JWT contra el JWKS del proveedor OAuth (`RS256`, `ES256` o `PS256`),
comprobando `iss`, `aud`, `exp` y `client_id`, y responde `401` siempre que la credencial falte o sea inválida. Solo
confía en `x-jarvix-application` para nombrar otra aplicación cuando el JWT verificado pertenezca a Jarvix Runtime; de
lo contrario, vincula la llamada al propio `client_id` del token.

En las cabeceras de lista (`x-jarvix-person-groups` y `x-jarvix-group-members`), Runtime codifica cada ID por separado
antes de unirlos con comas, por lo que un ID puede contener una coma codificada (`%2C`). **Divide siempre por `,`
primero y decodifica cada elemento después** con `decodeURIComponent` (una cabecera vacía `""` indica una lista vacía
`[]`; una cabecera ausente indica que no se envió lista).

En Node.js 26.15.1+, instala `@agentjarvix/sdk` (`npm install @agentjarvix/sdk`) y usa `createAccessVerifier` y
`readServiceCaller` de `@agentjarvix/sdk/access` para hacer ambas comprobaciones de forma segura (`readServiceCaller`
devuelve `x-jarvix-person` en `personId`; lee `x-jarvix-runtime-person` directamente de `request.headers` si tu
servidor también necesita el ID interno de la persona en el Runtime):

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

  let applicationId: string;
  try {
    applicationId = await verify(auth.slice(7));
  } catch (error) {
    if (error instanceof AccessRefused) return new Response("Unauthorized", { status: 401 });
    if (error instanceof AccessKeysUnavailable) return new Response("Service Unavailable", { status: 503 });
    throw error;
  }

  try {
    // Solo confía en x-jarvix-application cuando el JWT verificado pertenezca a Jarvix Runtime.
    return readServiceCaller(request.headers, {
      applicationId,
      trusted: applicationId === process.env.JARVIX_RUNTIME_CLIENT_ID,
    });
  } catch (error) {
    if (error instanceof CallerRefused) return new Response("Forbidden", { status: 403 });
    if (error instanceof CallerHeaderInvalid) return new Response("Bad Request", { status: 400 });
    throw error;
  }
}
```

## Archivos sin pasar por el modelo

Recibos, PDFs y hojas de cálculo viajan entre Jarvix Runtime y servidores MCP como recursos de archivo MCP
(`@agentjarvix/sdk/mcp`; consulta el [README de `jarvix-sdk`](https://github.com/agentjarvix/jarvix-sdk#readme) para
ver qué instalar junto), sin que sus bytes pasen por el modelo de lenguaje.

## Siguientes pasos

- Delega trabajo desde otro agente con [A2A](./a2a.md).
- Explora los servicios MCP multi-tenant listos para usar en [Services](./services-overview.md).
