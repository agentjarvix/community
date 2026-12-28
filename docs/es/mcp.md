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
MCP por tenant, y Jarvix puede llamar al servidor MCP de tu aplicación (y a los
[Jarvix Services](./services-overview.md)) para consultar datos y ejecutar acciones aprobadas.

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
| `x-jarvix-person` | `externalPersonId` de la persona (o `personId` del Runtime si no tiene uno). |
| `x-jarvix-time-zone` | Zona horaria IANA de la persona, cuando se conoce. |
| `x-jarvix-person-groups` | IDs de grupos de la persona (separados por comas) en un chat privado. |
| `x-jarvix-group` | ID del grupo cuando la llamada proviene de una conversación grupal. |
| `x-jarvix-group-members` | IDs de los miembros del grupo (separados por comas) en una llamada grupal. |
| `x-jarvix-run` | Tipo de ejecución actual (`CONVERSATION`, `WORK`, `COMPOSITION` o `CAPTURE`). |
| `x-jarvix-work` | `workId` actual (UUIDv7), cuando corresponde a un trabajo. |
| `x-jarvix-message` | ID del mensaje que disparó la ejecución (UUIDv7), cuando lo despertó un mensaje. |
| `x-jarvix-tenant-access` | Se envía como `true` solo en chats privados con alguien listado en `tenantDataPeople`. |

Los valores viajan codificados en percent-encoding. Decodifica cada cabecera con `decodeURIComponent` en tu servidor
MCP (y separa las listas separadas por comas, como `x-jarvix-person-groups` y `x-jarvix-group-members`, después de
leerlas).

## Archivos sin pasar por el modelo

Recibos, PDFs y hojas de cálculo viajan entre Jarvix Runtime y servidores MCP como recursos de archivo MCP, sin que sus
bytes pasen por el modelo de lenguaje.

## Siguientes pasos

- Delega trabajo desde otro agente con [A2A](./a2a.md).
- Explora los servicios MCP multi-tenant listos para usar en [Services](./services-overview.md).
