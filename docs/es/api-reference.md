---
id: api-reference
title: Referencia de la API
description: Referencia completa de endpoints HTTP, MCP y A2A de Jarvix Runtime, autenticación, errores y módulos de @agentjarvix/sdk.
kind: reference
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/es/docs/api-reference/
---

# Referencia de la API

URL base del servicio alojado: `https://api.agentjarvix.com`.

Todas las rutas en `/v1/*` autentican con `Authorization: Bearer $JARVIX_TOKEN` y usan cuerpos JSON
(`Content-Type: application/json`). El camino sencillo es usar la **clave de tu aplicación** directamente en servidores
y herramientas (nunca en el código de una página en el navegador; una clave revocada deja de funcionar en hasta 10
minutos). Si prefieres accesos cortos, cambia la clave en el endpoint de token OAuth 2.0 por un JWT Bearer válido por
**10 minutos** y renuévalo antes de vencer. Los parámetros de ruta (como `externalTenantId` o `externalRequestId`)
quedan restringidos a la aplicación autenticada.

## Respuestas de error

| Estado | Formato del cuerpo | Significado |
| --- | --- | --- |
| `400` | `{ "error": "invalid_request", "fields": [{ "field", "message" }] }` | Falló la validación de esquema, el cuerpo no coincide con la ruta o falló una precondición de dominio (como persona nueva sin `addresses` o capability apagada en `capabilitySettings`). |
| `401` | `{ "error": "unauthorized" }` | JWT Bearer ausente, inválido o vencido. |
| `404` | `{ "error": "unknown_tenant" }` (o `unknown_request`, `unknown_work`, `unknown_person`, `unknown_group`, `unknown_question`, `unknown_approval`, `unknown_capability`) | El recurso no existe para esta aplicación. |
| `409` | `{ "error": "tenant_exists" }` (o `request_conflict` con `fields`, `capability_installed`, `missing_model`, `group_not_on_tenant_number`) | Conflicto con el estado actual del recurso o regla de dominio. |
| `503` | `{ "error": "access_check_unavailable" }` o `{ "error": "conversation_busy" }` (con `Retry-After: 30`) | Indisponibilidad temporal al comprobar acceso o conversación activa que bloquea el borrado—reintenta tras la espera. |

## Tenants

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/v1/tenants` | Crea un tenant (`201 Created`, o `409 tenant_exists`). `status` no se acepta en `POST` (`400`). |
| `GET` | `/v1/tenants/{externalTenantId}` | Lee la configuración completa del tenant. |
| `PATCH` | `/v1/tenants/{externalTenantId}` | Actualiza ajustes del tenant (`null` restaura el valor por defecto de campos opcionales; `status` se acepta aquí). Cada clave en `capabilities` reemplaza la entrada completa de esa capability. |

## Pedidos y trabajo

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/requests` | Envía `OBJECTIVE`, `CONVERSATION` o `FACT` (`201` creado, `200` reenvío idempotente). Devuelve `{ work: [...], next: null }` (`work: []` para `FACT`). |
| `PATCH` | `/v1/tenants/{externalTenantId}/requests/{externalRequestId}` | Modifica un pedido abierto (`goal`, `people`, `approver`, `deadline`, `capabilitySettings`, `resultSchema`, etc.). Devuelve `{ work: [...], next: null }`. |
| `POST` | `/v1/tenants/{externalTenantId}/requests/{externalRequestId}/cancel` | Cancela un pedido abierto y avisa a los participantes contactados. Requiere cuerpo JSON (incluso `{}`; `reason` es opcional; sin cuerpo devuelve `400`). Devuelve `{ work: [...], next: null }`. |
| `GET` | `/v1/tenants/{externalTenantId}/work` | Lista trabajos en curso (query: `capability`, cursor `after`). |
| `GET` | `/v1/tenants/{externalTenantId}/work/{workId}` | Lee un trabajo con participantes, aprobaciones y resultado. |
| `POST` | `/v1/tenants/{externalTenantId}/questions/{questionId}/answer` | Responde un `QUESTION_ASKED` (`{ "answer" }` o `{ "unknown": true }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/work/{workId}/approvals/{approvalId}/approver` | Nombra o reemplaza a quien aprueba un visto bueno pendiente (`204`). |
| `POST` | `/v1/tenants/{externalTenantId}/work/{workId}/confirm` | Confirma o rechaza un `CONFIRMATION_REQUESTED` (`{ "confirmed": true }` o `{ "confirmed": false, "reason" }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/work/settle` | Termina o cancela trabajos abiertos (`{ "decision": "FINISH" | "CANCEL", "capability"?: "..." }`, `204`). |

## Eventos (outbox)

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/events` | Consulta **solo eventos no entregados** conservados hasta 30 días (query: `workId`, cursor `after`). |

## Personas

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/people/find` | Busca una persona conocida por dirección de canal en el cuerpo (evita teléfonos en logs de URL). |
| `PATCH` | `/v1/tenants/{externalTenantId}/people` | Actualiza `name` y/o `timeZone` de una persona. |
| `POST` | `/v1/tenants/{externalTenantId}/people/identify` | Vincula direcciones a una persona o asocia tu `externalPersonId` a un `personId` del Runtime. |
| `DELETE` | `/v1/tenants/{externalTenantId}/people` | Borra todo sobre una persona en el tenant (`204`, o `503 conversation_busy` con `Retry-After: 30`; emite `PERSON_ERASED`). |

## Grupos

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/groups` | Lista grupos de una persona (requiere `externalPersonId` o `personId` en la query, si no devuelve `400`; cursor `after` opcional). |
| `POST` | `/v1/tenants/{externalTenantId}/groups` | Crea un grupo lógico de la aplicación con miembros conocidos (`201`). |
| `GET` | `/v1/tenants/{externalTenantId}/groups/{groupId}` | Lee detalles y miembros de un grupo. |
| `PATCH` | `/v1/tenants/{externalTenantId}/groups/{groupId}` | Renombra un grupo. |
| `PUT` | `/v1/tenants/{externalTenantId}/groups/{groupId}/participation` | Cambia cómo participa el Runtime en un grupo de WhatsApp del número del tenant. |
| `PUT` | `/v1/tenants/{externalTenantId}/groups/{groupId}/members` | Agrega un miembro al grupo. |
| `DELETE` | `/v1/tenants/{externalTenantId}/groups/{groupId}/members` | Quita un miembro del grupo. |
| `DELETE` | `/v1/tenants/{externalTenantId}/groups/{groupId}` | Borra un grupo junto con su conversación, archivos y memoria (`204`, o `503 conversation_busy` con `Retry-After: 30`). |

## Conversaciones

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/conversations/return` | Devuelve a Jarvix Runtime una conversación que tenía el equipo del tenant (`204`). |

## Capabilities de aplicación

| Método | Ruta | Descripción |
| --- | --- | --- |
| `PUT` | `/v1/capabilities/{name}` | Crea (`201`) o reemplaza (`200`) una capability de aplicación hecha solo de instrucciones. |
| `GET` | `/v1/capabilities` | Lista los manifiestos de las capabilities registradas por tu aplicación. |
| `GET` | `/v1/capabilities/{name}` | Lee una capability registrada con su manifiesto e instrucciones. |

## MCP, A2A y salud

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/mcp` | Servidor MCP Streamable HTTP sin estado del tenant (otros métodos responden `405 Allow: POST`). |
| `GET` | `/v1/tenants/{externalTenantId}/a2a/.well-known/agent-card.json` | Agent Card A2A del tenant. |
| `POST` | `/v1/tenants/{externalTenantId}/a2a` | Endpoint A2A JSON-RPC de tareas del tenant. |
| `GET` | `/health` | Comprobación de salud sin autenticación (`200`). |

## SDK en TypeScript (`@agentjarvix/sdk`)

El SDK de código abierto en TypeScript ([agentjarvix/jarvix-sdk](https://github.com/agentjarvix/jarvix-sdk),
Apache-2.0) ofrece contratos tipados, esquemas Zod, verificación Standard Webhooks, validación de acceso OAuth y
cabeceras, utilidades de MCP y definiciones de capabilities:

```sh
npm install @agentjarvix/sdk
```

Requiere **Node.js 26.15.1 o superior** y solo publica ES modules, con imports por submódulo (sin importación de la
raíz). Mientras la versión empiece en `0`, instala una versión exacta. Consulta el
[README de `jarvix-sdk`](https://github.com/agentjarvix/jarvix-sdk#readme) para la lista completa de submódulos y qué
necesita instalado cada uno.

## Siguientes pasos

- Revisa los 17 eventos de webhook en la [Referencia de eventos](./events-reference.md).
- Consulta ejemplos completos en [Pedidos y trabajo](./requests-and-work.md) y [Webhooks](./webhooks.md).
