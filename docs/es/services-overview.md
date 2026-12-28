---
id: services-overview
title: Services
description: Conoce los Jarvix Services—servicios MCP abiertos y multi-tenant para ciudades, proveedores, recordatorios y finanzas.
kind: guide
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/es/docs/services-overview/
---

# Services

Los **Jarvix Services** son aplicaciones **MCP** independientes y multi-tenant dueñas de temas de dominio—con sus
propios datos, reglas y pruebas. Mientras Jarvix Runtime se encarga de cómo hablar con personas, los Services se
encargan de los temas con los que trabaja el agente.

Los Services son de código abierto (Apache-2.0 en `jarvix-services`) y funcionan con **cualquier** agente o
aplicación, con o sin Jarvix Runtime.

## Cómo funcionan los Services

- **Sin agente propio:** Un Service nunca habla directamente con personas. Cuando ocurre algo—como un recordatorio que
  vence—envía un aviso firmado (Standard Webhooks) a tu aplicación, y tu app decide si pedirle a Jarvix Runtime que
  hable con la persona.
- **Multi-tenant desde el día 0:** Cada llamada lleva la aplicación verificada y `x-jarvix-tenant` (además de
  `x-jarvix-person` y `x-jarvix-group` cuando corresponde), con los IDs de tu app. Una aplicación nunca accede a datos
  de otra.
- **Acceso OAuth:** Los Services validan los mismos tokens OAuth Bearer JWT de corta duración que Jarvix Runtime.
- **Archivos:** Recibos, PDFs y hojas de cálculo viajan entre Jarvix Runtime y un Service como recursos de archivo MCP,
  sin pasar por el modelo de lenguaje.

## Services en `jarvix-services`

| Service | Qué cubre | Estado |
| --- | --- | --- |
| **`cities-of-world`** | Ciudades del mundo, fronteras geográficas y resolución de a qué ciudad corresponde un nombre (coincidencia exacta primero, hasta 10 resultados, desambiguación por estado/país). | Service del núcleo |
| **`providers`** | Catálogo de proveedores (negocios de Overture y búsqueda unificada en catálogo, Google Places y web), historial por persona y proveedores bloqueados. Depende de `cities-of-world`. | Service del núcleo |
| **`reminders`** | Listas, tareas, recordatorios, resumen diario y rutinas periódicas de una persona o grupo. Avisa a tu app cuando vence algo. | Service del núcleo |
| **`finances`** | Libros de caja, entradas y salidas (modelo de partida doble sin jerga contable), saldos calculados, resúmenes y exportaciones para reembolsos. | Service del núcleo |

## Usar un Service con o sin Jarvix Runtime

- **Con Jarvix Runtime:** Conecta el Service como servidor MCP de tu aplicación (o de los tenants que elijas). El
  Runtime reenvía el contexto en las cabeceras `x-jarvix-*`. Consulta [MCP](./mcp.md).
- **Sin Jarvix Runtime:** Llama al Service directamente desde tu backend o agente de IA por MCP con tu token Bearer
  OAuth y la cabecera `x-jarvix-tenant`.

## Siguientes pasos

- Revisa todas las cabeceras `x-jarvix-*` en [MCP](./mcp.md).
- Consulta cómo se complementan Services y Capabilities en [Capabilities](./capabilities-overview.md).
