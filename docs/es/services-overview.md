---
id: services-overview
title: Services
description: Conoce los Jarvix Services—servicios MCP multi-tenant para ciudades, proveedores, recordatorios y finanzas.
kind: guide
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/es/docs/services-overview/
---

# Services

Los **Jarvix Services** son aplicaciones **MCP** independientes y multi-tenant dueñas de temas de dominio—con sus
propios datos, reglas y pruebas. Mientras Jarvix Runtime se encarga de cómo hablar con personas, los Services se
encargan de los temas con los que trabaja el agente.

Los Jarvix Services funcionan con **cualquier** agente o aplicación, con o sin Jarvix Runtime.

## Cómo funcionan los Services

- **Sin agente propio:** Un Service nunca habla directamente con personas. Cuando ocurre algo—como un recordatorio que
  vence—envía un aviso firmado (Standard Webhooks) a tu aplicación, y tu app decide si pedirle a Jarvix Runtime que
  hable con la persona.
- **Acceso OAuth verificado primero:** Cada llamada debe incluir un JWT Bearer OAuth 2.0 válido en
  `Authorization: Bearer`. Los Services validan esa credencial primero (respondiendo `401` si falta o es inválida)
  antes de leer cualquier cabecera `x-jarvix-*` (`createAccessVerifier` y `readServiceCaller` en
  `@agentjarvix/sdk/access`).
- **Multi-tenant desde el día 0:** Una vez verificado quien llama, `x-jarvix-tenant` (además de `x-jarvix-person` y
  `x-jarvix-group` cuando corresponde) acota la llamada a los IDs de tu app. Una aplicación nunca accede a datos de
  otra. Consulta [MCP](./mcp.md) para ver la verificación de la credencial y la lectura de cabeceras.
- **Revisiones MCP (`2026-07-28` y `2025-11-25`):** Los cuatro Jarvix Services sirven ambas revisiones MCP en la misma
  dirección; tu biblioteca cliente elige la revisión sin ninguna configuración en el servidor.
- **Archivos:** Recibos, PDFs y hojas de cálculo viajan entre Jarvix Runtime y un Service como recursos de archivo MCP,
  sin pasar por el modelo de lenguaje.

## Services del núcleo

| Service | Qué cubre | Estado |
| --- | --- | --- |
| **`cities-of-world`** | Ciudades del mundo, fronteras geográficas y resolución de a qué ciudad corresponde un nombre (coincidencia exacta primero, hasta 10 resultados, desambiguación por estado/país). | Service del núcleo |
| **`providers`** | Catálogo de proveedores (negocios de Overture y búsqueda unificada en catálogo, Google Places y web), historial por persona y proveedores bloqueados. Depende de `cities-of-world`. | Service del núcleo |
| **`reminders`** | Listas, tareas, recordatorios, resumen diario y rutinas periódicas de una persona o grupo. Avisa a tu app cuando vence algo. | Service del núcleo |
| **`finances`** | Libros de caja, entradas y salidas (modelo de partida doble sin jerga contable), saldos calculados, resúmenes y exportaciones para reembolsos. | Service del núcleo |

## Recordatorios, rutinas y próximos pasos en grupos

El service `reminders` sigue cuatro reglas diseñadas para conversaciones privadas y en grupo:

- **Grupo o privado:** Lo que nace en un grupo va al grupo, y lo privado queda en privado. Un recordatorio de grupo sin
  responsable llega en un único mensaje al grupo y nunca insiste. Un recordatorio asignado (y el aviso de asignación)
  también va al grupo nombrando al responsable; si insiste, las repeticiones van en privado solo al responsable. Quien
  no está en el grupo recibe lo suyo en privado. Las personas pueden pedir cambiar el destino (entre grupo y privado;
  sin responsable, solo quien lo creó puede moverlo a privado). Si Jarvix no puede escribir en el grupo, el
  responsable—o quien lo creó si no hay responsable—recibe un aviso privado.
- **Una alerta, un mensaje:** Cada alerta de recordatorio (en privado o en un grupo) sale como un único mensaje fijo
  con su título y notas—ningún modelo la reescribe, y la conversación sigue normalmente cuando la persona responde.
  Cuando insiste, Jarvix elige el próximo momento entre 15 minutos y 7 días adelante (respetando lo que la persona
  indique sobre horarios y pasando insistencias nocturnas a la mañana siguiente).
- **Rutinas:** Las rutinas programadas pertenecen al service `reminders` (aparte del resumen diario). A la hora fijada,
  Jarvix ejecuta un trabajo por su cuenta y envía el resultado adonde se pidió la rutina—al grupo o en privado, con
  opción de cambiarlo. Informa solo lo que cambió, o envía una línea corta si no hay novedades. Por conversación, las
  personas pueden ver, pausar, reanudar, ejecutar ahora o borrar una rutina (las rutinas personales pertenecen solo a
  esa persona; cualquier miembro controla la de un grupo). Por defecto admite hasta 10 rutinas activas por persona y 10
  por grupo. Un fallo se avisa una vez mientras sigue la próxima ejecución; tres fallos seguidos pausan la rutina, y
  dos ejecuciones de la misma rutina nunca corren a la vez.
- **Próximos pasos en grupos:** Cuando las personas de un grupo acuerdan tareas sin dirigirse a Jarvix, Jarvix espera a
  que la conversación se calme, envía un solo mensaje al grupo con quién hace qué y pregunta si debe anotarlas—las
  guarda solo tras un sí y no avisa a nadie en privado. Los avisos simples del día a día (como algo que se terminó o
  completar una tarea ya guardada) siguen siendo automáticos, sin preguntar.

## Usar un Service con o sin Jarvix Runtime

- **Con Jarvix Runtime:** Conecta el Service como servidor MCP de tu aplicación (o de los tenants que elijas). El
  Runtime reenvía el contexto en las cabeceras `x-jarvix-*`. Consulta [MCP](./mcp.md).
- **Sin Jarvix Runtime:** Llama al Service directamente desde tu backend o agente de IA por MCP con tu token Bearer
  OAuth y la cabecera `x-jarvix-tenant`.

## Siguientes pasos

- Revisa todas las cabeceras `x-jarvix-*` en [MCP](./mcp.md).
- Consulta cómo se complementan Services y Capabilities en [Capabilities](./capabilities-overview.md).
