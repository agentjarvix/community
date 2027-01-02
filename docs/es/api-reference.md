---
id: api-reference
title: Referencia de API
description: Referencia completa de rutas HTTP, Web Channel, MCP y A2A de Jarvix Runtime y del paquete @agentjarvix/sdk 0.7.0.
kind: reference
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/es/docs/api-reference/
---

# Referencia de API

Qué dirección usar:

- **Con la clave de una app, o desde una página con el Web Channel:** `https://api.agentjarvix.com`. La clave de una app
  alcanza las rutas bajo `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/`. Una página alcanza `/web/v1/` con
  el acceso de una persona.
- **Como plataforma:** la dirección que recibes de nosotros. Todas las demás rutas `/v1/` funcionan únicamente allí.
- `$JARVIX_URL` en los ejemplos es la dirección que te corresponde.

Todas las rutas `/v1/*` se autentican con `Authorization: Bearer $JARVIX_TOKEN` y cuerpos JSON
(`Content-Type: application/json`, hasta **1 MiB** por llamada JSON; cuerpos mayores devuelven `413 request_too_large`,
y los archivos se suben aparte).

- **Credenciales de plataforma** (JWTs Bearer OAuth 2.0 breves de **10 minutos**) pueden llamar a cualquier ruta `/v1/*`
  de los tenants, apps conectadas y agentes de esa plataforma.
- **Claves de apps conectadas** (pegadas directamente como `Bearer $JARVIX_TOKEN` en servidores y herramientas, nunca en
  código de navegador, o intercambiadas mediante OAuth 2.0; una clave revocada deja de funcionar al instante) alcanzan
  únicamente `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/...` para los agentes incluidos en `grants`. Toda
  app autorizada puede llamar a `requests`, `work`, `questions`, `files`, `events`, `mcp` y `a2a` en ese agente; las
  demás rutas del agente exigen `changesAgent: true` en el permiso (`403 agent_change_forbidden`), y las rutas de tenant
  o plataforma devuelven `403 only_platform`.
- **Rutas del Web Channel** (`/web/v1/*`) se autentican con el `token` de 10 minutos por persona emitido en
  `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/web/accesses`.

## Respuestas de error

Revisa siempre el **código de error**, nunca el texto del mensaje:

- En respuestas HTTP (y rechazos de herramientas MCP con `isError: true`), revisa el campo JSON `error` (por ejemplo
  `"invalid_request"`), nunca los textos de `message`.
- En errores de protocolo MCP, revisa el código numérico JSON-RPC (`-32602` para herramienta desconocida, `-32603` para
  fallo interno). Ante un agente desconocido, el endpoint MCP devuelve HTTP `404` con `{"error":"unknown_agent"}` tanto
  en `2026-07-28` como en `2025-11-25` (el cliente oficial fijado a `2026-07-28` muestra `"Version negotiation failed"`
  en su lugar—comprueba siempre el código).

| Estado | Formato del cuerpo | Significado |
| --- | --- | --- |
| `400` | `{ "error": "invalid_request", "fields": [{ "field", "message" }] }` (o `path_mismatch`, `number_invalid`, `invalid_phone`, `order_mismatch`, `type_not_accepted`, `too_large`, `too_long`, `length_unknown`, `not_heard`) | Falló la validación del esquema, el cuerpo no coincide con la ruta URL o el archivo/entrada incumple el formato. |
| `401` | `{ "error": "unauthorized" }` | Credencial Bearer faltante, inválida, revocada o vencida. |
| `403` | `{ "error": "only_platform" }`, `{ "error": "agent_change_forbidden" }` o `{ "error": "another_platform" }` | Una app conectada llamó a una ruta de plataforma/tenant, a un agente sin permiso o a una ruta de gestión del agente sin `changesAgent: true`, o `x-jarvix-platform` indicó otra plataforma. |
| `404` | `{ "error": "unknown_agent" }` (o `unknown_tenant`, `unknown_app`, `unknown_key`, `unknown_webhook_secret`, `unknown_member`, `unknown_site`, `unknown_free_action`, `unknown_source`, `unknown_rule`, `unknown_study`, `unknown_statement`, `unknown_request`, `unknown_work`, `unknown_person`, `unknown_group`, `unknown_question`, `unknown_approval`, `unknown_capability`) | El recurso no existe (o pertenece a otra plataforma, tenant o agente sin permiso). |
| `409` | `{ "error": "tenant_exists" }` (o `agent_exists`, `app_exists`, `site_exists`, `source_exists`, `agent_in_setup`, `setup_incomplete`, `agent_inactive`, `agent_turned_off`, `work_disabled`, `spending_limit_reached`, `knowledge_base_not_registered`, `rules_full`, `reading_off`, `request_conflict`, `already_answered`, `superseded`, `no_sign_in`, `no_webhook_url`, `still_ending`, `phone_taken`, `own_number`, `number_in_use`, `number_is_contact`, `number_managed_by_operator`, `capability_installed`, `capability_in_use`, `missing_model`, `group_not_on_agent_number`, `address_already_theirs`, `address_of_agent`, `address_not_registered`) | Conflicto con el estado actual del recurso o regla de negocio. |
| `413` | `{ "error": "request_too_large" }` | El cuerpo JSON superó 1 MiB. |
| `422` | `{ "error": "address_invalid" }` (o `address_not_public`, `same_number`, `unknown_grant_agent`, `unknown_site_agent`) | Dirección inválida/no pública o referencia a un agente fuera del tenant. |
| `503` | `{ "error": "access_check_unavailable" }`, `{ "error": "key_provider_unavailable" }`, `{ "error": "whatsapp_unavailable" }`, `{ "error": "knowledge_base_unavailable" }`, `{ "error": "channel_unavailable" }` o `{ "error": "conversation_busy" }` (con `Retry-After: 30`) | Indisponibilidad temporal o conversación activa que bloquea el borrado—reintenta tras la espera. |

## Tenants

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/v1/platform` | Lee `{ key, name }` de la plataforma en cuyo nombre actúa la llamada. |
| `GET` | `/v1/tenants` | Lista los tenants de la plataforma (cursor `after`), incluyendo `spendingLimitUsd`, `spendingLimitPeriod`, `spentUsd` y `spentThisMonthUsd` de cada tenant. |
| `POST` | `/v1/tenants` | Crea un tenant (`externalTenantId`, `name`, `owners` opcional, `spendingLimitUsd` opcional, `spendingLimitPeriod` opcional: `TOTAL` o `MONTH`; `201 Created` o `409 tenant_exists`). |
| `GET` | `/v1/tenants/{externalTenantId}` | Lee datos del tenant, dueños (con `addresses` y `confirmedAt`), `spendingLimitUsd`, `spendingLimitPeriod`, `spentUsd` y `spentThisMonthUsd`. |
| `PATCH` | `/v1/tenants/{externalTenantId}` | Actualiza `name`, `owners` (reemplaza la lista), `spendingLimitUsd` (`null` limpia campos opcionales) o `spendingLimitPeriod` (`TOTAL` o `MONTH`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/people` | Borra a una persona (`{ "externalTenantId", "externalPersonId" }`) en todos los agentes del tenant que la conozcan. |

## Apps conectadas y claves

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/apps` | Lista las apps conectadas al tenant con permisos, claves activas (solo metadatos) y conteo de fallos de webhook. |
| `POST` | `/v1/tenants/{externalTenantId}/apps` | Conecta una app (`name`, `grants` opcional) y emite su primera clave (`201`, devuelve `{ key, clientId, clientSecret, app }` una sola vez). |
| `GET` | `/v1/tenants/{externalTenantId}/apps/{appId}` | Lee una app conectada. |
| `PATCH` | `/v1/tenants/{externalTenantId}/apps/{appId}` | Actualiza `name` o `webhookUrl` (`null` pasa la app a lectura de avisos; devuelve `webhookSecret` una vez al configurar la primera URL). |
| `PUT` | `/v1/tenants/{externalTenantId}/apps/{appId}/grants/{externalAgentId}` | Otorga o actualiza acceso a un agente (`{ receivesUnrequested, changesAgent }`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/apps/{appId}/grants/{externalAgentId}` | Quita el acceso de la app a ese agente. |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/keys` | Crea una clave adicional para la app (`{ name }`, `201`). |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/keys/{keyId}/replace` | Crea una clave de reemplazo manteniendo válida la anterior por `daysTogether` (`1`, `7` o `30`, `201`). |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/keys/{keyId}/revoke` | Revoca la clave al instante (el trabajo abierto de la app continúa). |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/webhook-secret/replace` | Rota el secreto de firma del webhook de la app, firmando con ambos por `daysTogether` (`1`, `7` o `30`). |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/try` | Envía un aviso `APP_TRIED` al `webhookUrl` de la app y devuelve `{ delivered, status }`. |
| `GET` | `/v1/tenants/{externalTenantId}/apps/{appId}/notices` | Lista hasta 20 avisos recientes de la app (solo metadatos, nunca texto de conversación). |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/notices/retry` | Reintenta de inmediato los avisos fallidos de la app. |

## Agentes y números de WhatsApp

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/agents` | Lista los agentes del tenant (cursor `after`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents` | Crea un agente en `SETUP` (`201 Created`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/summaries` | Lee configuración completa más `workInProgress`, `activeToday` y `hasConversations` de hasta 50 agentes del tenant. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}` | Lee todas las opciones del agente, `spendingLimitPeriod`, `spentUsd` y `spentThisMonthUsd`. |
| `PATCH` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}` | Actualiza opciones del agente, sale del setup (`leaveSetup: true`) o cambia `status` (`ACTIVE` / `INACTIVE`) y `open`. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/capabilities` | Lista las capabilities disponibles y la configuración actual del agente en cada una. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/number` | Lee el estado del número de WhatsApp del agente, código QR y código de vinculación (`Cache-Control: no-store`). |
| `PUT` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/number` | Conecta o reconecta el número de WhatsApp del agente (`{ "number": "+..." }`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/number/disconnect` | Desconecta el número de WhatsApp del agente sin liberarlo (`DISCONNECTED`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/number` | Libera el número de WhatsApp, que deja de pertenecer al agente. |
| `GET` | `/v1/numbers` | Lista los números de WhatsApp de los tenants de la plataforma que habían conectado y no están conectados ahora, de agentes no desactivados (cursor `after`; avanza hasta que `next` sea `null`, `Cache-Control: no-store`). |

## Ayuda del Equipo

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/team` | Lista los miembros del equipo del tenant en orden de consulta. |
| `POST` | `/v1/tenants/{externalTenantId}/team` | Agrega un miembro al equipo (`name`, `addresses`, `mayAnswer`, `mayApprove`, `mayTake`, `subject` opcional; `201`). |
| `PUT` | `/v1/tenants/{externalTenantId}/team/order` | Reordena el equipo del tenant (`memberIds`, listando cada miembro una vez). |
| `PATCH` | `/v1/tenants/{externalTenantId}/team/{memberId}` | Actualiza campos del miembro (un número nuevo en `addresses` lo devuelve a `INVITED` para una nueva presentación). |
| `DELETE` | `/v1/tenants/{externalTenantId}/team/{memberId}` | Quita al miembro de la lista del equipo (`204`). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team` | Lee el `state` de confirmación (`INVITED`, `CONFIRMED`, `WRONG_NUMBER`, `REFUSED`) de cada miembro con este agente. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team-settings` | Lee `routing` (`SUBJECT_THEN_ORDER` u `ORDER`), `waitMinutes`, `whenNoAnswer` (`NEXT` o `SAME`), `emailOwners` y `ownerFallback`. |
| `PATCH` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team-settings` | Actualiza cómo enruta y espera este agente las preguntas al equipo. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team-questions` | Lista preguntas pendientes (y con `since`, respondidas/cerradas) sin identidad del cliente (query: `since`, `role`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team-questions/{questionId}/answer` | Responde una pregunta pendiente (`{ "text": "..." }`), reanudando la conversación con la respuesta. |

## Base de Conocimiento, reglas y estudio

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/sources` | Lista las fuentes de la Base de Conocimiento del tenant (`SITE`, `FILE`, `NOTE`) con fechas de revisión, errores y estado de estudio de archivos. |
| `POST` | `/v1/tenants/{externalTenantId}/sources` | Agrega un `SITE` web, URL de `FILE` o `NOTE` del equipo (`language`: `PORTUGUESE`, `ENGLISH` u `OTHER`; `201`). |
| `POST` | `/v1/tenants/{externalTenantId}/sources/files?fileName=...&language=...` | Sube un archivo (bytes crudos en el cuerpo, hasta 25 MiB; PDF de hasta 200 páginas, JPEG/PNG o audio de hasta 5 minutos) a la Base de Conocimiento (`201`). |
| `PUT` | `/v1/tenants/{externalTenantId}/sources/{sourceId}/file?language=...` | Reemplaza un archivo subido en la Base de Conocimiento (`204`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/sources/{sourceId}` | Elimina una fuente de la Base de Conocimiento (`204`). |
| `GET` | `/v1/tenants/{externalTenantId}/rules` | Lista las reglas de negocio confirmadas (`STUDY` u `OWNER`) vigentes en el tenant. |
| `POST` | `/v1/tenants/{externalTenantId}/rules` | Agrega una regla del dueño (`text`, `externalAgentIds` opcional; `201`). |
| `PATCH` | `/v1/tenants/{externalTenantId}/rules/{ruleId}` | Actualiza `text` o `externalAgentIds` de una regla. |
| `DELETE` | `/v1/tenants/{externalTenantId}/rules/{ruleId}` | Elimina una regla de negocio (`204`). |
| `GET` | `/v1/tenants/{externalTenantId}/study` | Lee el último estudio de la Base de Conocimiento del tenant (`WAITING`, `READING`, `DONE`, `PARTIAL`, `FAILED`), declaraciones extraídas, propuestas y elementos no leídos. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/study` | Lee el estudio del tenant comparado con la configuración actual de un agente específico. |
| `POST` | `/v1/tenants/{externalTenantId}/study` | Inicia un estudio de todas las fuentes del tenant (o reintenta un archivo subido con `{ "sourceId": "..." }`). |
| `PUT` | `/v1/tenants/{externalTenantId}/study/statements/{statementId}/decision` | Confirma (`YES`, con `correction` opcional), rechaza (`NO`) o limpia (`null`) una declaración del estudio. |

## Sitios

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/sites` | Lista los sitios registrados del tenant, su estado por agente, resultado del inicio de sesión, `waitingPages` y `freeActions` permitidas. |
| `POST` | `/v1/tenants/{externalTenantId}/sites` | Registra un sitio (`address`, `guidance` hasta 4,000 caracteres, `usedBy`: `TEAM` o `EVERYONE`, `externalAgentIds` opcional y `signIn` sellado opcional). |
| `GET` | `/v1/tenants/{externalTenantId}/sites/{siteId}` | Lee un sitio registrado (nunca devuelve credenciales secretas). |
| `PATCH` | `/v1/tenants/{externalTenantId}/sites/{siteId}` | Actualiza `address`, `guidance`, `usedBy`, `externalAgentIds` o `signIn` (cambiar `address` sin nuevo `signIn` limpia el acceso guardado). |
| `DELETE` | `/v1/tenants/{externalTenantId}/sites/{siteId}` | Elimina el sitio (`204`). Los agentes dejan de usarlo y lo leído en él se elimina. Lo que tu equipo corrigió se conserva. |
| `PUT` | `/v1/tenants/{externalTenantId}/sites/{siteId}/on` | Activa o desactiva el sitio para un agente (`{ externalAgentId, isOn }`, devuelve `{ canceledSends }`). |
| `PUT` | `/v1/tenants/{externalTenantId}/sites/{siteId}/sign-in` | Reemplaza `user`, `password` y `authenticatorKey` opcional (`204`). |
| `POST` | `/v1/tenants/{externalTenantId}/sites/{siteId}/sign-in/test` | Prueba el inicio de sesión en el sitio (`202 Accepted`; resultado en `signInResult`). |
| `GET` | `/v1/tenants/{externalTenantId}/sites/approvals?externalAgentId=...` | Lista aprobaciones pendientes de formularios en los sitios que usa un agente. |
| `GET` | `/v1/tenants/{externalTenantId}/sites/{siteId}/approvals` | Lista envíos pendientes (`PENDING` o `MAYBE_SENT`) de un sitio. |
| `POST` | `/v1/tenants/{externalTenantId}/sites/{siteId}/approvals/{approvalId}` | Aprueba o rechaza el envío en el sitio (`decision`: `APPROVED` o `REJECTED`, `allowAlways`, `decidedBy`). |
| `POST` | `/v1/tenants/{externalTenantId}/sites/{siteId}/approvals/{approvalId}/arrival` | Registra si un envío `MAYBE_SENT` llegó al sitio (`arrived`, `decidedBy`). |
| `GET` | `/v1/tenants/{externalTenantId}/sites/{siteId}/waiting-pages` | Lista páginas leídas tras inicio de sesión que esperan confirmación antes de usarse en respuestas. |
| `POST` | `/v1/tenants/{externalTenantId}/sites/{siteId}/waiting-pages/confirm` | Confirma `versionIds` (`{ versionIds, decidedBy }`) para responder con esas páginas. |
| `POST` | `/v1/tenants/{externalTenantId}/sites/{siteId}/waiting-pages/refuse` | Rechaza `versionIds` (`{ versionIds, decidedBy }`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/sites/{siteId}/free-actions/{actionId}` | Quita una acción preaprobada de la lista del sitio (`204`). |

## Pedidos, trabajo, archivos y eventos outbox

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests` | Envía un `OBJECTIVE`, `CONVERSATION`, `FACT` o `MESSAGE` (`201` creado, `200` repetición idempotente). Devuelve `{ work: [...], next: null }`. |
| `PATCH` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests/{externalRequestId}` | Modifica un pedido abierto en curso. Devuelve `{ work: [...], next: null }`. |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests/{externalRequestId}/cancel` | Cancela un pedido abierto y avisa a los participantes ya contactados (requiere cuerpo JSON, incluso `{}`). Devuelve `{ work: [...], next: null }`. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/work` | Lista el trabajo abierto en el agente (query: `capability`, cursor `after`). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/{workId}` | Lee un trabajo (abierto o cerrado) con participantes, aprobaciones y resultado. |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/questions/{questionId}/answer` | Responde a un `QUESTION_ASKED` (`{ "answer" }` o `{ "unknown": true }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/{workId}/approvals/{approvalId}/approver` | Define o reemplaza el aprobador de un visto bueno pendiente (`204`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/{workId}/confirm` | Confirma o rechaza un `CONFIRMATION_REQUESTED` (`{ "confirmed": true }` o `{ "confirmed": false, "reason" }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/settle` | Termina o cancela el trabajo abierto (`{ "decision": "FINISH" \| "CANCEL", "capability"?: "..." }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/files?fileName=...` | Sube un archivo para referenciar en `files` de un pedido (bytes crudos en el cuerpo, MIME en `Content-Type`; `201`, enviado solo en chats privados). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/events` | Consulta **solo eventos no entregados** conservados hasta por 30 días (query: `workId`, cursor `after`). |

## Personas, grupos y conversaciones

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/people/find` | Busca a una persona conocida por dirección de canal en el cuerpo JSON. |
| `PATCH` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/people` | Actualiza `name`, `timeZone` y/o `registered` de una persona. |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/people/identify` | Vincula direcciones (y `registered` o `confirmationText` opcionales) a una persona, asocia `externalPersonId` a `personId` o registra persona `trial: true` por 24 h en el Web Channel (solo plataforma). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/people/prove-address` | Envía código en el chat privado de la persona para probar titularidad de una dirección (`text` debe incluir `{code}`, opcionales `{number}` y `{agentNumber}`; emite `ADDRESS_PROVEN`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/people` | Borra todo sobre una persona en este agente (`204`, o `503 conversation_busy` con `Retry-After: 30`; emite `PERSON_ERASED`). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups` | Lista grupos de una persona (`externalPersonId` o `personId` en query) o los grupos donde está el número del agente (cursor `after`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups` | Crea un grupo definido por la app con miembros conocidos (`201`). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}` | Lee detalles y miembros del grupo. |
| `PATCH` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}` | Cambia el nombre de un grupo. |
| `PUT` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}/participation` | Define la participación en un grupo de WhatsApp (`BLOCKED`, `OBSERVE` o `PARTICIPATE`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}/quiet-notice` | Pide una vez el evento `GROUP_QUIET` cuando nadie escriba en el grupo por `afterSeconds`. |
| `PUT` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}/members` | Agrega un miembro al grupo. |
| `DELETE` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}/members` | Quita un miembro del grupo. |
| `DELETE` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}` | Borra un grupo junto con su conversación, archivos y memoria (`204`, o `503 conversation_busy`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/conversations/return` | Devuelve una conversación del equipo del tenant a Jarvix Runtime (`204`). |

## Web Channel

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/v1/web/origins` | Lee los orígenes web permitidos en la plataforma para páginas del Web Channel. |
| `PUT` | `/v1/web/origins` | Reemplaza los orígenes permitidos (`{ "origins": ["https://app.example.com"] }`, hasta 50). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/web/accesses` | Emite `{ token, expiresAt }` de 10 minutos en el Web Channel para `{ person }`. |
| `GET` | `/web/v1/events` | Stream Server-Sent Events (`message`, `activity`, `conversation`; retoma con `Last-Event-ID`). Usa el token `Bearer` de la persona en el Web Channel. |
| `POST` | `/web/v1/messages` | Envía mensaje en el Web Channel (`TEXT`, `SELECTION`, `REACTION` o `FILE`, más `context` opcional de un turno; devuelve `429 daily_limit` con `resetsAt` al superar `webDailyMessageLimit`). |
| `POST` | `/web/v1/files?fileName=...` | Sube un archivo desde la conversación del Web Channel. |
| `GET` | `/web/v1/files/{fileId}` | Descarga un archivo de la conversación del Web Channel. |

## Capabilities y acciones de plataforma

| Método | Ruta | Descripción |
| --- | --- | --- |
| `PUT` | `/v1/capabilities/{name}` | Crea (`201`) o reemplaza (`200`) una capability de plataforma de solo instrucciones (`kind: "PLATFORM"`). |
| `PUT` | `/v1/capabilities/{name}/allowed` | Autoriza una capability instalada del núcleo o de la comunidad para los agentes de tu plataforma (`204`, o `404 unknown_capability`). |
| `DELETE` | `/v1/capabilities/{name}/allowed` | Retira el permiso de una capability instalada en tu plataforma (`204`, `404 unknown_capability` o `409 capability_in_use`). |
| `GET` | `/v1/capabilities` | Lista los manifiestos de las capabilities registradas por tu plataforma. |
| `GET` | `/v1/capabilities/{name}` | Lee una capability registrada con su manifiesto e instrucciones. |
| `PUT` | `/v1/actions` | Reemplaza las acciones declaradas de herramientas MCP de tu plataforma (`approval`: `FREE` o `REQUIRED`, `runs`, `approver` opcional). |

## MCP, A2A y salud

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/mcp` | Servidor MCP Streamable HTTP sin estado que expone las diez herramientas de trabajo en las revisiones `2026-07-28` y `2025-11-25` en la misma dirección (otros métodos devuelven `405 Allow: POST`; un agente desconocido devuelve `404 {"error":"unknown_agent"}`). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/a2a/.well-known/agent-card.json` | Agent Card A2A por agente con la skill `work`. |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/a2a` | Endpoint JSON-RPC A2A por agente (`SendMessage`, `GetTask`, `ListTasks`, `CancelTask`; exige `A2A-Version: 1.0`). |
| `GET` | `/health` | Comprobación pública de liveness (`200`). |
| `GET` | `/ready` | Comprobación pública de readiness (`200` o `503`). |

## SDK en TypeScript (`@agentjarvix/sdk` `0.7.0`)

El SDK oficial de código abierto ([agentjarvix/jarvix-sdk](https://github.com/agentjarvix/jarvix-sdk), Apache-2.0)
ofrece contratos tipados, esquemas Zod, cliente de navegador del Web Channel, verificación Standard Webhooks, validación
OAuth y de cabeceras, utilidades de archivos MCP y definición de capabilities:

```sh
npm install @agentjarvix/sdk@0.7.0
```

La versión `0.7.0` sigue aceptando todo lo que una app enviaba con `0.6.0` y añade:

- **`spendingLimitPeriod` (`"TOTAL"` o `"MONTH"`) y `spentThisMonthUsd`** en tenants y agentes (y en cada elemento de
  `TenantPage`), para que el límite de uso cuente el costo acumulado de modelos y máquinas desde el primer día
  (`"TOTAL"`, por defecto cuando se omite) o el mes UTC en curso (`"MONTH"`, reanudándose automáticamente al comenzar el
  mes siguiente).
- **`keptDocuments` (por defecto `false`) y `keptDocumentsLimit` (`1`–`10000`, por defecto `50`)** en los agentes,
  permitiendo que una persona o un grupo pida en la conversación que el agente guarde documentos y enlaces, los liste o
  los olvide y responda a partir de ellos después en sus propias conversaciones (no dentro de un trabajo en curso; solo
  enlaces cuando el agente usa almacenamiento de archivos propio; activar `keptDocuments` requiere `knowledge-base`
  registrado para todos los agentes de la plataforma—o devuelve `409 knowledge_base_not_registered`—junto con sus cuatro
  acciones de lectura declaradas como `FREE` en `PUT /v1/actions`).
- **`sitesByConversation`** en los agentes (por defecto `false`), que permite a una persona pedir en la conversación que
  el agente use un sitio indicado por ella—ingresando su propio inicio de sesión mediante un enlace de un solo uso en el
  chat privado cuando haga falta y esperando su visto bueno antes de enviar nada allí.
- **`addresses` en `Tenant.owners`**, además de `NamedPlatform` (`GET /v1/platform`) y `StoppedNumberPage`
  (`GET /v1/numbers`).

Requiere **Node.js 26.15.1 o superior** (`@agentjarvix/sdk/web-channel` también corre en navegadores) y distribuye solo
módulos ES con importaciones por subruta (`./contract`, `./web-channel`, `./webhook`, `./access`, `./mcp`,
`./capability`, `./ownership`, `./overture`, `./region-boundary`). Mientras la versión empiece por `0`, instala una
versión exacta. Consulta el [README de `jarvix-sdk`](https://github.com/agentjarvix/jarvix-sdk#readme) para ver las
dependencias opcionales de cada subruta.

## Siguientes pasos

- Consulta los 23 eventos de webhook en la [Referencia de eventos](./events-reference.md).
- Revisa ejemplos completos en [Pedidos y trabajo](./requests-and-work.md) y [Webhooks](./webhooks.md).
