---
id: tenants
title: Tenants, agentes y apps
description: Modela plataformas, tenants, agentes y apps conectadas, y configura Base de Conocimiento, Sitios, Ayuda del Equipo y borrado de datos.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/es/docs/tenants/
---

# Tenants, agentes y apps

Jarvix separa **quién es el cliente del negocio**, **quién habla con las personas** y **qué sistemas llaman a la API**:

- **Plataforma:** un producto que usa Jarvix Runtime y tiene sus propios clientes.
- **Tenant:** un cliente de una plataforma—por ejemplo, un gimnasio, una clínica o un municipio—identificado por tu
  `externalTenantId`.
- **Agente:** quien habla con las personas para un tenant, identificado por `externalAgentId`. Un tenant tiene **uno o
  más agentes**. Cada agente mantiene su propio nombre, tono, número de WhatsApp, horarios de contacto, capabilities,
  personas, grupos, conversaciones, trabajos y memoria; dos agentes del mismo tenant nunca ven las personas ni las
  conversaciones del otro.
- **App:** un sistema conectado a un tenant, con claves propias y webhook opcional. Una app llega únicamente a los
  agentes de su tenant para los que tiene permiso explícito (`grants`).

Los agentes de un mismo tenant comparten lo que pertenece al negocio en conjunto: fuentes de la **Base de
Conocimiento**, **Sitios** registrados, **reglas** confirmadas, el **equipo**, las **apps** conectadas y el **límite de
uso** del tenant (`spendingLimitUsd`). Crear un nuevo tenant o agente no requiere ningún cambio manual en tu proveedor
OAuth.

## Crear y actualizar un tenant

Solo una plataforma registrada por Jarvix administra tenants por la API (`POST /v1/tenants`, `GET /v1/tenants`,
`GET /v1/tenants/{externalTenantId}` y `PATCH /v1/tenants/{externalTenantId}`); los clientes del Console crean su
cuenta, su agente, la conexión de WhatsApp y las claves de app en
[console.agentjarvix.com](https://console.agentjarvix.com):

```bash
curl -X POST "$JARVIX_URL/v1/tenants" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalTenantId": "northside-fitness",
    "name": "Northside Fitness",
    "owners": [
      {
        "externalPersonId": "owner-dana",
        "name": "Dana Reed",
        "addresses": [{ "channel": "WHATSAPP", "address": "+525555550199" }]
      }
    ],
    "spendingLimitUsd": 250
  }'
```

Devuelve `201 Created` con el objeto `Tenant` (`externalTenantId`, `name`, `owners` con sus `addresses` y `confirmedAt`,
`spendingLimitUsd`, `spendingLimitPeriod`, `spentUsd`, `spentThisMonthUsd` y `createdAt`), o `409 Conflict`
(`tenant_exists`) si ese `externalTenantId` ya existe en tu plataforma. `spendingLimitPeriod` indica qué cuenta
`spendingLimitUsd` entre todos los agentes del tenant (uso de modelos y máquinas en USD): `"TOTAL"` (todo desde el
primer día, valor por defecto al omitirse) o `"MONTH"` (el mes UTC en curso, reanudándose automáticamente al iniciar el
mes siguiente). Cuando el uso correspondiente alcanza `spendingLimitUsd`, no se inician conversaciones ni trabajos
nuevos (`409 spending_limit_reached`), mientras que el trabajo en curso termina.

## Crear, activar y actualizar un agente

Crear un agente por la API (`POST $JARVIX_URL/v1/tenants/{externalTenantId}/agents`) también es exclusivo de una
plataforma registrada (una clave de app creada en `console.agentjarvix.com` actualiza un agente ya existente con `PATCH`
en `https://api.agentjarvix.com` cuando tiene `changesAgent: true`):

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
```

Todo agente nuevo nace con `status: "SETUP"` y no responde a nadie hasta salir de la configuración inicial. Una vez
definidos `contactHours`, `timeZone` y `locale`, envía `PATCH /v1/tenants/{externalTenantId}/agents/{externalAgentId}`
con `leaveSetup: true` (pasando `status` a `"ACTIVE"`, o `409 setup_incomplete` indicando qué falta) y `open: true`
cuando esté listo para responder fuera del equipo y de los trabajos abiertos:

- `GET /v1/tenants/{externalTenantId}/agents` — lista paginada de los agentes del tenant.
- `POST /v1/tenants/{externalTenantId}/agents/summaries` — lectura por lote de hasta 50 agentes con `workInProgress`,
  `activeToday` y `hasConversations` (solo credenciales de plataforma).
- `GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}` — configuración completa del agente y uso (`spentUsd` y
  `spentThisMonthUsd`).
- `PATCH /v1/tenants/{externalTenantId}/agents/{externalAgentId}` — actualización parcial (`null` restablece un campo
  opcional a su valor por defecto; `personality` cambia campo por campo; en `capabilities`, cada clave enviada reemplaza
  la entrada completa de esa capability).

## Configuración del agente

| Campo | Obligatorio | Por defecto | Descripción |
| --- | --- | --- | --- |
| `externalTenantId` | Sí | — | Identificador del tenant (debe coincidir con la ruta URL). |
| `externalAgentId` | Sí | — | Identificador estable de este agente dentro del tenant. |
| `name` | Sí | — | Nombre visible del agente. |
| `status` / `leaveSetup` | Solo en `PATCH` | `SETUP` | Nace en `SETUP`. Envía `leaveSetup: true` con `contactHours`, `timeZone` y `locale` definidos para pasar a `ACTIVE`; luego `status` alterna entre `ACTIVE` e `INACTIVE`. |
| `open` | No | `false` | Mientras es `false`, el agente responde solo a su equipo y a participantes de trabajos abiertos, y no entra en grupos. |
| `timeZone` | Antes de `leaveSetup` | `null` | Zona horaria IANA (por ejemplo `America/Mexico_City`). |
| `locale` | Antes de `leaveSetup` | `null` | Idioma BCP 47 (por ejemplo `es-MX`). |
| `contactHours` | Antes de `leaveSetup` | `null` | Franjas en que el agente puede iniciar contacto (`weekdays` 1=Lun a 7=Dom, `start` y `end` `HH:MM`). |
| `teamHours` | No | `null` | Franjas en que el equipo humano atiende y el agente se aparta (terminando las conversaciones ya iniciadas). |
| `personality` | No | `{}` | Campos opcionales `name`, `tone`, `personality`, `disclosesVirtualAssistant`, `otherSubjects`, `does` y `doesNot`. |
| `answers` | No | `NAMED` | A quién responde en privado: `ANYONE`, `NAMED` (equipo, `agentDataPeople` o `answeredPeople`) o `REGISTERED` (también personas marcadas con `registered: true` por una app). Quienes participan en trabajos abiertos siempre reciben respuesta. (`answersStrangers` es el alias booleano: `true` = `ANYONE`, `false` = `NAMED`.) |
| `answeredPeople` | No | `[]` | Personas atendidas en privado cuando `answers` es `NAMED` o `REGISTERED`, cada una como `{ externalPersonId }`, `{ personId }` o `{ channel, address }`. Se las atiende en todos los canales donde el agente las reconoce. Enviar la lista reemplaza la anterior, y quien sale de ella sin haber escrito nunca al agente se elimina. |
| `speaksFor` | No | `BUSINESS` | En nombre de quién escribe el agente a terceros cuando se le pide en el chat: `BUSINESS` (resguarda teléfono y nombre completo de quien pidió) o `REQUESTER`. |
| `workEnabled` | No | `true` | Cuando es `false`, el trabajo abierto termina, nuevos pedidos de trabajo devuelven `409 work_disabled` y los pedidos `MESSAGE` siguen saliendo. |
| `memoryEnabled` | No | `true` | Cuando es `false`, el agente no consulta ni guarda memoria por persona (lo que ya sabía se conserva para cuando vuelva a `true`). |
| `personalAccountsEnabled` | No | `false` | Permite que una persona conecte su propio número de WhatsApp pidiéndolo al agente en privado. |
| `keptDocuments` | No | `false` | Permite que una persona o un grupo pida en la conversación que el agente guarde documentos (PDFs de hasta 200 páginas, Word, Excel y fotos JPEG/PNG, hasta 25 MB) y enlaces web, los liste u olvide y responda citando la fuente después en las conversaciones (no dentro de un trabajo en curso). Un agente con almacenamiento de archivos propio guarda solo enlaces. Mientras es `false`, no guarda nada ni lista u olvida lo guardado. Definir `true` requiere `knowledge-base` registrado para todos los agentes de la plataforma (`409 knowledge_base_not_registered`), con `knowledge-base_search`, `knowledge-base_read`, `knowledge-base_read_document` y `knowledge-base_list_documents` declaradas como `FREE` para `CONVERSATION` y `WORK` en `PUT /v1/actions` (junto con las demás acciones de la plataforma). |
| `keptDocumentsLimit` | No | `50` | Máximo de documentos y enlaces (`1`–`10000`) que cada persona o grupo puede mantener guardados con el agente a la vez. Reducirlo no borra lo ya guardado; quien supere el nuevo límite conserva lo suyo y no guarda elementos nuevos. |
| `sitesByConversation` | No | `false` | Permite que una persona pida en la conversación que el agente use un sitio nombrado por ella, ingresando su inicio de sesión mediante un enlace de un solo uso en el chat privado cuando haga falta (solo ella lo usa, y todo envío allí espera su visto bueno). |
| `retentionDays` | No | `null` | Días de retención de conversaciones y memoria; `null` los conserva hasta que se solicite su borrado. |
| `maximumActiveContacts` | No | `3` | Máximo de personas con las que habla en paralelo para un mismo trabajo. |
| `appAnswerMinutes` | No | `30` | Minutos que Jarvix espera la respuesta de la app a `QUESTION_ASKED` antes de preguntar al equipo del tenant. |
| `approvalEnabled` | No | `true` | Cuando es `false`, las acciones que requieren visto bueno esperan y nunca se ejecutan sin él. |
| `approvalRequirements` | No | `[]` | Acciones que siempre requieren visto bueno en este agente, con su `approver`. |
| `groupsEnabled` | No | `false` | Habilita la participación en grupos de canal. |
| `groupSpeaksBySelf` | No | `["WORK_IN_PROGRESS"]` | Cuándo habla en grupos sin ser mencionado (`WORK_IN_PROGRESS`, `CAN_HELP`). |
| `groupWorkDecidedBy` | No | `REQUESTER` | Quién decide sobre un trabajo abierto en un grupo (`REQUESTER` o `ANY_MEMBER`). |
| `memoryExcludedSubjects` | No | `[]` | Temas en lenguaje natural que nunca se guardan en memoria (por ejemplo `"datos clínicos"`). |
| `agentDataPeople` | No | `[]` | Personas autorizadas a consultar datos generales del agente en privado (`x-jarvix-agent-access: true`). |
| `notFoundPlace` | No | `null` | Adónde dirigir cuando la Base de Conocimiento no tiene respuesta: `{ kind: "TEAM" }`, `{ kind: "PHONE", number }` o `{ kind: "LINK", url }`. |
| `spendingLimitUsd` | No | `null` | Límite opcional en dólares (modelos y máquinas) de este agente dentro del `spendingLimitUsd` del tenant. |
| `spendingLimitPeriod` | No | `TOTAL` | Qué cuenta `spendingLimitUsd`: `TOTAL` (desde el primer día, por defecto al omitirse) o `MONTH` (mes UTC actual, reanudándose el mes siguiente). |
| `webDailyMessageLimit` | No | `null` | Límite opcional de mensajes por persona cada 24 horas en el Web Channel (`429 daily_limit` con `resetsAt`). |
| `capabilities` | No | `{}` | Mapa de capability a `{ enabled, settings?, rule? }`. |
| `services` | No | `null` | Nombres de services de la plataforma que usa este agente; `null` usa todos los ofrecidos por la plataforma. |

## Apps conectadas y claves

La plataforma conecta apps a un tenant en `/v1/tenants/{externalTenantId}/apps` y otorga acceso a agentes concretos en
`PUT /v1/tenants/{externalTenantId}/apps/{appId}/grants/{externalAgentId}`:

- **Permisos (`grants`):** `{ receivesUnrequested, changesAgent }`. Toda app autorizada en un agente puede enviar
  pedidos, consultar sus trabajos, responder preguntas y llamar a MCP o A2A en ese agente. `receivesUnrequested: true`
  también entrega trabajos y preguntas iniciados en el chat sin pedido de esa app; `changesAgent: true` permite
  administrar personas, grupos, conversaciones, número, accesos del Web Channel y opciones del agente (sin ello, esas
  rutas responden `403 agent_change_forbidden`).
- **Claves:** `POST .../apps` y `POST .../apps/{appId}/keys` devuelven `{ key, clientId, clientSecret, app }` una sola
  vez (Jarvix nunca almacena la clave en claro). Pega `key` directamente en `Authorization: Bearer $JARVIX_TOKEN` en
  servidores y herramientas, o intercambia `clientId` y `clientSecret` mediante OAuth 2.0. Rota claves sin corte con
  `POST .../keys/{keyId}/replace` (`daysTogether`: `1`, `7` o `30`) o revoca una clave al instante con
  `POST .../keys/{keyId}/revoke`.

## Qué saben y usan los agentes del tenant

- **Base de Conocimiento, reglas y estudio (`/sources`, `/rules`, `/study`):** El dueño aporta direcciones de sitios,
  archivos subidos (PDFs de hasta 200 páginas y 25 MB, fotos y audios transcritos de hasta 5 minutos) y notas del
  equipo. El service `knowledge-base` lee todo el sitio por adelantado—incluidas páginas renderizadas por script y los
  PDFs, documentos Word y hojas de cálculo a los que enlaza—y mantiene pasajes versionados revisados periódicamente.
  Cada respuesta proviene estrictamente de los pasajes encontrados y nombra su fuente; cuando los documentos no
  responden o discrepan, el agente lo indica y dirige a `notFoundPlace`. Las reglas confirmadas (`/rules` o
  declaraciones confirmadas en `/study`) acompañan al agente en cada turno sin depender de búsqueda. Para que el agente
  responda desde la Base de Conocimiento, la plataforma también debe declarar las cuatro acciones de lectura
  `knowledge-base_*` como `FREE` en `PUT /v1/actions` (consulta [Services](./services-overview.md)). Además, cuando
  `keptDocuments` es `true` en un agente (lo que exige `knowledge-base` registrado para todos los agentes de la
  plataforma, o `409 knowledge_base_not_registered`), una persona o un grupo puede pedir en la conversación guardar
  hasta `keptDocumentsLimit` documentos y enlaces propios (solo enlaces cuando el agente usa almacenamiento de archivos
  propio), respondiendo en las conversaciones y no dentro de un trabajo en curso: lo que una persona guarda en privado
  le responde solo a ella en privado y nunca aparece en `/sources`, lo guardado en un grupo responde en ese grupo y en
  el chat privado de sus miembros actuales, y olvidar un elemento—o borrar a la persona, el grupo o el agente—borra
  también sus pasajes.
- **Sitios (`/sites`):** Registra un sitio una sola vez con `address`, `signIn` sellado opcional (`user`, `password` y
  `authenticatorKey` opcional, nunca expuestos al modelo ni devueltos por la API), audiencia (`usedBy`: `TEAM` o
  `EVERYONE`) y `guidance` en texto libre (hasta 4,000 caracteres) explicando qué aprender, buscar o hacer allí. Cada
  persona usa una sesión de navegador aislada: el agente consulta datos, deja preguntas o completa formularios de una
  página, vuelve a revisar cuando la respuesta tarda horas o días y lleva el resultado a la misma conversación. Antes de
  enviar algo en un sitio, espera un visto bueno explícito para esa página, esos campos y ese botón—salvo que el dueño
  haya autorizado esa acción (`allowAlways: true` en `POST .../sites/{siteId}/approvals/{approvalId}`, listada en
  `freeActions`). Aun en un formulario autorizado, si un campo de texto libre incluye datos personales de quien pidió,
  sigue esperando visto bueno. Las páginas leídas tras inicio de sesión esperan confirmación en `waiting-pages`, salvo
  que el `guidance` autorice su uso inmediato. Además, cuando `sitesByConversation` es `true` en un agente, una persona
  también puede pedir en la conversación que el agente use un sitio indicado por ella (ingresando su acceso mediante un
  enlace de un solo uso enviado a su chat privado; solo ella usa ese sitio, y todo lo que se envíe allí espera su visto
  bueno).
- **Ayuda del Equipo (`/team`, `/team-settings`, `/team-questions`):** Registra al equipo en el tenant (`mayAnswer`,
  `mayApprove`, `mayTake` y un `subject` opcional como `"precios y pagos"`). Cada agente se presenta dentro de su
  `contactHours` y no envía consultas de clientes antes de recibir confirmación (`CONFIRMED`). Cuando el agente desconoce
  algo que pregunta un cliente—incluso sin ninguna app conectada—le avisa que lo va a consultar, elimina nombre,
  teléfono y datos privados de la pregunta, consulta al miembro correspondiente (`SUBJECT_THEN_ORDER` u `ORDER`,
  recurriendo al WhatsApp de un dueño confirmado si nadie de la lista puede responder) y lleva la respuesta de vuelta a
  la conversación. Las preguntas pendientes también pueden listarse y responderse en
  `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team-questions`.

## Desactivar un agente y borrar datos

- **Desactivar un agente (`status: "INACTIVE"`), apagar `workEnabled` o desactivar una capability:** No empieza nada
  nuevo, mientras el trabajo en curso termina. Lista trabajos abiertos con
  `GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/work` y termínalos o cancélalos explícitamente con
  `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/settle`.
- **Borrar a una persona:** `DELETE /v1/tenants/{externalTenantId}/agents/{externalAgentId}/people` borra todo sobre una
  persona en un agente (o `DELETE /v1/tenants/{externalTenantId}/people` en todos los agentes del tenant que conozcan
  ese `externalPersonId`), cancelando primero su trabajo abierto y emitiendo `PERSON_ERASED`. Cuando alguien pide borrar
  sus datos por WhatsApp, el agente advierte que la conexión de WhatsApp conserva su propia copia de mensajes aparte del
  borrado por persona en el Runtime.

## Siguientes pasos

- Envía trabajo a un agente en [Pedidos y trabajo](./requests-and-work.md).
- Consulta todas las rutas de tenants, apps, agentes, sitios, conocimiento y equipo en la [Referencia de API](./api-reference.md).
