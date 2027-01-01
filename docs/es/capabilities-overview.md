---
id: capabilities-overview
title: Capabilities
description: Conoce qué son las Jarvix Capabilities, en qué se diferencian de los Services y cómo las activan plataformas, agentes y pedidos.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/es/docs/capabilities-overview/
---

# Capabilities

Una **capability** es un paquete modular de lo que un agente sabe hacer: **trabajar con personas**, **entender al dueño
y su negocio** y **actuar en el mundo real**—desde dar seguimiento y negociar hasta responder con información del
negocio, trabajar en sitios registrados, hacer llamadas telefónicas, gestionar correo y agenda, realizar compras y pagos
aprobados y actuar ante señales externas.

Las capabilities son distintas de los [Services](./services-overview.md):

| | Capability | Service |
| --- | --- | --- |
| **Rol** | Lo que el agente sabe hacer: trabajar con personas, entender al dueño y su negocio y actuar en el mundo real | Un tema de dominio o motor compartido, con sus propios datos, reglas y pruebas |
| **Formato** | Agent Plugins (`plugin.json`, `skills/`, herramientas MCP opcionales) | Aplicación MCP multi-tenant independiente para cualquier agente |
| **Activación** | Se activa y desactiva por plataforma, agente y pedido | Se conecta por MCP a la plataforma, a agentes elegidos o a otro stack |
| **Ejemplos** | Follow-up, Negotiation, Interview, Información del negocio, Media Reading, Aprendizaje, Web Search, Navegador, Llamadas, Correo electrónico, Agenda, Compras y pagos, Señales del mundo | Cities of World, Providers, Reminders, Finances, Knowledge Base, Web Browser |

Negociar un precio es una capability. El catálogo de negocios que venden el servicio—o la Base de Conocimiento que
indexa y busca los documentos del cliente—es un Service.

## Qué no es una capability

Hablar con varias personas por un mismo objetivo (`maximumActiveContacts`), preguntar al equipo del tenant cuando el
agente desconoce una respuesta (**Ayuda del Equipo**), participar en grupos (`groupsEnabled`), solicitar aprobaciones
(`approvalEnabled`), activar o desactivar trabajos (`workEnabled`) y memoria (`memoryEnabled`) y elegir a quién
responder (`answers`) vienen integrados en Jarvix Runtime. Son opciones del agente o comportamientos permanentes, no
capabilities para instalar.

## Tres tipos de capabilities

- **Core (`CORE`)** — creadas y mantenidas por el equipo de Jarvix; corren dentro del proceso del Runtime. Consulta el
  [Catálogo de capabilities](./capabilities-catalog.md).
- **Plataforma (`PLATFORM`)** — capabilities hechas solo de instrucciones y registradas por tu plataforma mediante
  `PUT /v1/capabilities/{name}`. Contienen las instrucciones de tu producto y son visibles únicamente para los tenants y
  agentes de tu plataforma.
- **Comunidad (`COMMUNITY`)** — capabilities en formato Agent Plugins que corren en procesos aislados con `access`
  declarado. Para proponer o publicar una capability comunitaria, abre una conversación en
  [Ideas](https://github.com/agentjarvix/community/discussions/categories/ideas).

## Cómo activar y desactivar capabilities

La activación fluye de arriba hacia abajo en tres niveles:

1. **Plataforma** define qué capabilities instaladas pueden usar sus agentes (`PUT /v1/capabilities/{name}/allowed` y
   `DELETE /v1/capabilities/{name}/allowed`) y asigna los alias de modelos requeridos.
2. **Agente** activa o desactiva cada capability—y personaliza sus opciones o agrega una `rule`—con
   `PATCH /v1/tenants/{externalTenantId}/agents/{externalAgentId}` dentro de `capabilities` (consultable en
   `GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/capabilities`).
3. **Pedido** puede acotar el conjunto activo con `capabilities` o ajustar opciones para ese trabajo con
   `capabilitySettings`.

Si una capability declara `requires`, activarla enciende automáticamente las capabilities que necesita (por ejemplo,
activar [Notice with Confirmation](./capabilities-catalog.md#notice-with-confirmation) también activa
[Follow-up](./capabilities-catalog.md#follow-up)). Desactivar una capability requerida mientras una dependiente sigue
activa se rechaza indicando qué capability la necesita. Al desactivar una capability, el trabajo en curso termina con
ella, o tu app puede liquidar el trabajo abierto mediante
`POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/settle`.

## Siguientes pasos

- Explora todas las capabilities en el [Catálogo de capabilities](./capabilities-catalog.md).
- Crea y registra una capability en [Escribir una capability](./write-a-capability.md).
