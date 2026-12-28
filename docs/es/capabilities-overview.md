---
id: capabilities-overview
title: Capabilities
description: Entiende qué son las Jarvix Capabilities, en qué se diferencian de los Services y cómo las activan apps y tenants.
kind: guide
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/es/docs/capabilities-overview/
---

# Capabilities

Una **capability** es un paquete modular de lo que el agente sabe hacer: **trabajar con personas**, **entender al dueño
y su negocio** y **actuar en el mundo real**—desde hacer seguimiento y negociar hasta responder con información del
negocio, navegar sitios web, hacer llamadas, gestionar correo y agenda, realizar compras y pagos aprobados y actuar
ante señales del mundo.

Las capabilities son distintas de los [Services](./services-overview.md):

| | Capability | Service |
| --- | --- | --- |
| **Qué es** | Lo que el agente sabe hacer: trabajar con personas, entender al dueño y su negocio y actuar en el mundo real | Un tema de dominio, con datos, reglas y pruebas propios |
| **Formato** | Agent Plugins (`plugin.json`, `skills/`, herramientas MCP opcionales) | Aplicación MCP multi-tenant independiente para cualquier agente |
| **Activación** | Se activa y desactiva por aplicación, tenant y pedido | Se conecta vía MCP a cualquier app o agente |
| **Ejemplos** | Follow-up, Negociación, Entrevista, Información del negocio, Lectura de medios, Aprendizaje, Búsqueda en internet, Navegador, Llamadas, Correo electrónico, Agenda, Compras y pagos, Señales del mundo | Cities of World, Providers, Reminders, Finances |

Negociar un precio es una capability. El catálogo de quienes venden el servicio es un Service.

## Qué no es una capability

Conversar con varias personas por un mismo objetivo, participar en grupos (`groupsEnabled`), pedir visto bueno
(`approvalEnabled`) y responder a quien escribe fuera de un trabajo abierto (`answersStrangers`) forman parte del
núcleo de Jarvix Runtime. Son comportamientos nativos o ajustes del tenant, no capabilities que se instalen.

## Tres tipos de capability

- **Núcleo (`CORE`)** — mantenidas por el equipo de Jarvix y ejecutadas dentro del proceso del Runtime. Consulta el
  [Catálogo de capabilities](./capabilities-catalog.md).
- **Aplicación (`APPLICATION`)** — capabilities solo de instrucciones registradas por tu app mediante
  `PUT /v1/capabilities/{name}`. Guardan tus reglas de negocio y solo son visibles para los tenants de tu aplicación.
- **Comunidad (`COMMUNITY`)** — capabilities en formato Agent Plugins ejecutadas en procesos aislados con `access`
  declarado. Para proponer o publicar una capability de la comunidad, abre una discusión en
  [Ideas](https://github.com/agentjarvix/community/discussions/categories/ideas).

## Activar y desactivar capabilities

La activación sigue tres niveles de arriba hacia abajo:

1. **Aplicación** define qué capabilities pueden usar sus tenants (y completa los alias de modelo que requieran).
2. **Tenant** activa o desactiva cada capability—y ajusta su configuración—en `PATCH /v1/tenants/{externalTenantId}`
   dentro de `capabilities`.
3. **Pedido** puede limitar el conjunto activo en `capabilities` o ajustar parámetros para ese trabajo en
   `capabilitySettings`.

Si una capability declara `requires`, activarla activa automáticamente las capabilities que necesita (por ejemplo,
activar [Notice with Confirmation](./capabilities-catalog.md#notice-with-confirmation) también activa
[Follow-up](./capabilities-catalog.md#follow-up)). Desactivar una capability requerida mientras otra que depende de
ella siga activa se rechaza, y el rechazo nombra la capability que la necesita. Al desactivar una capability, los
trabajos ya en curso terminan usándola, o tu app puede cerrar o cancelar trabajos abiertos con
`POST /v1/tenants/{externalTenantId}/work/settle`.

## Siguientes pasos

- Revisa todas las capabilities en el [Catálogo de capabilities](./capabilities-catalog.md).
- Crea y registra una capability solo de instrucciones en [Escribir una capability](./write-a-capability.md).
