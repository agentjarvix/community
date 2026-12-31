---
id: tenants
title: Clientes (tenants)
description: Crea, consulta, actualiza y desactiva tenants aislados con horarios de contacto, personalidad, grupos y capabilities propias.
kind: guide
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/es/docs/tenants/
---

# Clientes (tenants)

Un **tenant** es un cliente de tu aplicación—por ejemplo, un gimnasio, una clínica o una tienda. Jarvix mantiene
números, personas, grupos, conversaciones, memoria y capabilities completamente separados para cada tenant.

Identificas cada tenant con tu propio `externalTenantId`. Crear un tenant nuevo no requiere cambios en tu proveedor
OAuth: cada llamada queda automáticamente limitada a los tenants de tu aplicación.

## Crear un tenant

Envía `POST https://api.agentjarvix.com/v1/tenants`:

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

Devuelve `201 Created` con el objeto completo del tenant, o `409 Conflict` (`tenant_exists`) si ese `externalTenantId`
ya existe para tu aplicación.

## Leer y actualizar un tenant

- `GET /v1/tenants/{externalTenantId}` — devuelve la configuración completa del tenant.
- `PATCH /v1/tenants/{externalTenantId}` — actualiza solo los campos que envíes. Enviar `null` elimina un campo opcional
  (volviendo a su valor por defecto). En `capabilities`, cada clave que envíes **reemplaza la entrada completa de esa
  capability**, así que `{ "enabled": false }` también borra sus `settings`. Activar una capability que tu aplicación
  no tiene devuelve `400`.

## Configuración del tenant

| Campo | Obligatorio | Por defecto | Descripción |
| --- | --- | --- | --- |
| `externalTenantId` | Sí | — | Tu identificador estable para el cliente. |
| `name` | Sí | — | Nombre visible del tenant. |
| `timeZone` | Sí | — | Zona horaria IANA (por ejemplo `America/Mexico_City`). |
| `locale` | Sí | — | Locale BCP 47 (por ejemplo `es-MX`). |
| `contactHours` | Sí | — | Ventanas permitidas para iniciar contacto (`weekdays` de 1=lun a 7=dom, `start` y `end` `HH:MM`). |
| `status` | No (solo `PATCH`) | `ACTIVE` | `ACTIVE` o `INACTIVE`. Se acepta solo en `PATCH` (enviar `status` en `POST` devuelve `400`). |
| `personality` | No | `{}` | Campos opcionales `name`, `tone`, `personality`, `disclosesVirtualAssistant` y `otherSubjects`. |
| `retentionDays` | No | `null` | Días para conservar conversaciones y memoria; `null` los conserva hasta que se pida borrarlos. |
| `maximumActiveContacts` | No | `3` | Máximo de personas con las que Jarvix habla a la vez para un mismo trabajo. |
| `applicationAnswerMinutes` | No | `30` | Minutos que Jarvix espera respuesta de tu app a `QUESTION_ASKED` antes de preguntar a `team`. |
| `team` | No | `[]` | Lista ordenada de personas del equipo consultadas si la app no responde a tiempo. |
| `approvalEnabled` | No | `true` | Cuando es `false`, las acciones que requieren visto bueno nunca se ejecutan (no corren sin aprobación). |
| `approvalRequirements` | No | `[]` | Acciones adicionales que siempre exigen visto bueno en este tenant, con su aprobador (consulta el orden de aprobadores en [Pedidos y trabajo](./requests-and-work.md)). |
| `groupsEnabled` | No | `false` | Activa la participación en grupos de canales. |
| `groupSpeaksBySelf` | No | `["WORK_IN_PROGRESS"]` | Cuándo Jarvix habla en grupos sin que lo llamen (`WORK_IN_PROGRESS`, `CAN_HELP`). |
| `groupWorkDecidedBy` | No | `REQUESTER` | Quién decide en un trabajo abierto en grupo (`REQUESTER` o `ANY_MEMBER`). |
| `answersStrangers` | No | `false` | Define si responde a quien escribe fuera de un trabajo en curso. |
| `memoryExcludedSubjects` | No | `[]` | Temas en texto plano que nunca se guardan en memoria (por ejemplo `"datos clínicos"`). |
| `tenantDataPeople` | No | `[]` | Personas autorizadas a ver datos de todo el tenant en privado (`x-jarvix-tenant-access: true`). |
| `capabilities` | No | `{}` | Mapa de nombre de capability a `{ enabled, settings? }`. |

## Desactivar un tenant o apagar una capability

- **Desactivar un tenant (`status: "INACTIVE"`):** No empieza nada nuevo. El trabajo ya en curso continúa hasta terminar,
  y se sigue respondiendo a las personas del tenant sobre él.
- **Apagar una capability:** No empieza nada nuevo con esa capability, mientras el trabajo ya en curso termina con ella.

En ambos casos puedes listar el trabajo abierto con `GET /v1/tenants/{externalTenantId}/work` e indicar explícitamente
a Jarvix que lo concluya o lo cancele con `POST /v1/tenants/{externalTenantId}/work/settle` (`{ "decision": "FINISH" }`
o `{ "decision": "CANCEL" }`, opcionalmente filtrado por `capability`).

## Borrar una persona o un tenant

- **Borrar una persona:** Cancela primero el trabajo abierto de la persona (avisando a quienes fueron contactados que
  ya no hace falta) y después elimina sus registros y memoria en ese tenant. La propia persona puede pedir al agente en
  un chat privado que la olvide, o el operador puede ejecutar el comando de borrado de persona del Runtime.
- **Borrar un tenant:** El comando de borrado de tenant del Runtime muestra primero los IDs y conteos antes de
  confirmar cualquier eliminación. Una vez confirmado, cierra el tenant a nuevos mensajes, espera a que termine el
  trabajo activo, libera su número de WhatsApp, borra su memoria, elimina sus registros y pone los archivos almacenados
  en cola de borrado—retomando de forma segura desde donde se detuvo si se interrumpe.
- **Copia de mensajes en la conexión de WhatsApp:** Cuando una persona pide al agente borrar sus datos (o es borrada en
  el Runtime), el agente advierte que la conexión de WhatsApp conserva una copia de los mensajes aparte del borrado por
  persona del Runtime (por ahora sin plazo automático de vencimiento; liberar o borrar el número completo elimina los
  datos de la cuenta en la conexión).

## Siguientes pasos

- Envía trabajo al tenant en [Pedidos y trabajo](./requests-and-work.md).
- Consulta todos los endpoints en la [Referencia de la API](./api-reference.md).
