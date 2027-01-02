---
id: services-overview
title: Services
description: Conoce los Jarvix Services—servicios MCP multi-tenant para ciudades, proveedores, recordatorios, finanzas, base de conocimiento y navegador web.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/es/docs/services-overview/
---

# Services

Los **Jarvix Services** son aplicaciones **MCP** independientes y multi-tenant dueñas de temas de dominio y motores
compartidos—con sus propios datos, reglas y pruebas. Mientras Jarvix Runtime se encarga de cómo hablar con personas, los
Services se encargan de los temas y las fuentes con las que trabaja el agente.

Los Jarvix Services funcionan con **cualquier** agente o aplicación, con o sin Jarvix Runtime.

## Cómo funcionan los Services

- **Sin agente propio:** Un Service nunca habla directamente con personas. Cuando ocurre algo—como un recordatorio que
  vence—envía un aviso firmado (Standard Webhooks) a tu aplicación, y tu app decide si pedirle a Jarvix Runtime que
  hable con la persona.
- **Acceso OAuth verificado primero:** Cada llamada debe incluir un JWT Bearer OAuth 2.0 válido en
  `Authorization: Bearer`. Los Services validan esa credencial primero (respondiendo `401` si falta o es inválida)
  antes de leer cualquier cabecera `x-jarvix-*` (`createAccessVerifier`, `readServiceCaller` y `readPlatformCaller` en
  `@agentjarvix/sdk/access`).
- **Multi-tenant desde el día 0:** Una vez verificado quien llama, `x-jarvix-platform`, `x-jarvix-tenant` y
  `x-jarvix-agent` (además de `x-jarvix-person` y `x-jarvix-group` cuando corresponde) acotan la llamada a los IDs de tu
  plataforma. Una plataforma o tenant nunca accede a datos de otro. Consulta [MCP](./mcp.md) para la verificación de
  credenciales y lectura de cabeceras.
- **Revisiones MCP (`2026-07-28` y `2025-11-25`):** Los Jarvix Services sirven ambas revisiones MCP en la misma
  dirección; tu biblioteca cliente elige la revisión sin ninguna configuración en el servidor.
- **Archivos:** Recibos, PDFs y hojas de cálculo viajan entre Jarvix Runtime y un Service como recursos de archivo MCP,
  sin pasar por el modelo de lenguaje.

## Services del núcleo

| Service | Qué cubre | Estado |
| --- | --- | --- |
| **`cities-of-world`** | Ciudades del mundo, fronteras geográficas y resolución de a qué ciudad corresponde un nombre (coincidencia exacta primero, hasta 10 resultados, desambiguación por estado/país). | Service del núcleo |
| **`providers`** | Catálogo de proveedores (negocios de Overture Maps y búsqueda unificada en el catálogo, directorios de lugares y la web), historial por persona y proveedores bloqueados. Depende de `cities-of-world`. | Service del núcleo |
| **`reminders`** | Listas, tareas, recordatorios, resumen diario y rutinas periódicas de una persona o grupo. Avisa a tu app cuando vence algo. | Service del núcleo |
| **`finances`** | Libros de caja, entradas y salidas (modelo de partida doble sin jerga contable), saldos calculados, resúmenes y exportaciones para reembolsos. | Service del núcleo |
| **`knowledge-base`** | Lee sitios enteros registrados (incluidas páginas renderizadas por script mediante `web-browser` y los PDFs, documentos Word y hojas de cálculo a los que enlazan), archivos enviados por el dueño (PDFs de hasta 200 páginas y 25 MB, fotos y audios transcritos) y notas del equipo. Divide los documentos según su estructura en pasajes versionados revisados periódicamente para que cada respuesta nombre su fuente exacta. | Service del núcleo |
| **`web-browser`** | Abre páginas web renderizadas por script en sesiones limpias (alcanzando solo direcciones públicas `http`/`https`, con colas separadas para conversaciones en vivo y lectura de sitios) y ejecuta visitas en navegadores aislados por persona sobre sitios registrados. | Service del núcleo |

## Base de Conocimiento y Sitios registrados

`knowledge-base` y `web-browser` trabajan juntos para que el agente pueda tanto **responder con lo que el negocio ya
escribió** como **usar los sistemas que el dueño registró**:

- **Lectura anticipada y cita de fuentes:** Cuando el dueño registra un sitio o sube archivos, `knowledge-base` lee por
  adelantado cada página y archivo compatible dentro del sitio—abriendo las páginas renderizadas por script con
  `web-browser` cuando la lectura simple llega vacía—y guarda pasajes versionados según la estructura del documento. Al
  responder, el agente usa estrictamente los pasajes encontrados y nombra la fuente exacta (sin completar con
  conocimiento general; las preguntas sin respuesta en los documentos se registran y se dirigen al `notFoundPlace` del
  agente).
- **Declarar las acciones de lectura de la Base de Conocimiento (`PUT /v1/actions`):** Con el servidor registrado como
  `knowledge-base`, tu plataforma debe declarar `knowledge-base_search`, `knowledge-base_read`,
  `knowledge-base_read_document` y `knowledge-base_list_documents` en `PUT /v1/actions`, cada una con
  `approval: "FREE"` y `runs: ["CONVERSATION", "WORK"]`. Las cuatro herramientas solo leen; sin esta declaración, cada
  búsqueda exige un visto bueno y no se ejecuta en la conversación, por lo que el agente nunca responde desde la Base de
  Conocimiento. Como `PUT /v1/actions` reemplaza toda la lista de la plataforma, inclúyelas junto con las demás acciones
  de tu plataforma:

  ```json
  {
    "actions": [
      {
        "name": "knowledge-base_search",
        "description": "Searches the customer's documents and sites for what answers the question.",
        "approval": "FREE",
        "runs": ["CONVERSATION", "WORK"]
      },
      {
        "name": "knowledge-base_read",
        "description": "Reads a passage that the search returned, with its source.",
        "approval": "FREE",
        "runs": ["CONVERSATION", "WORK"]
      },
      {
        "name": "knowledge-base_read_document",
        "description": "Reads a whole document of the business, page by page.",
        "approval": "FREE",
        "runs": ["CONVERSATION", "WORK"]
      },
      {
        "name": "knowledge-base_list_documents",
        "description": "Lists the documents of the business that this agent may read.",
        "approval": "FREE",
        "runs": ["CONVERSATION", "WORK"]
      }
    ]
  }
  ```

- **Documentos y enlaces guardados en la conversación (`keptDocuments`):** Cuando un agente activa `keptDocuments`, una
  persona o un grupo puede pedir explícitamente en el chat guardar un archivo (PDF de hasta 200 páginas, Word, Excel o
  foto JPEG/PNG, hasta 25 MB; solo enlaces cuando el agente usa almacenamiento propio) o un enlace web (hasta
  `keptDocumentsLimit`, por defecto `50`), listar lo guardado u olvidarlo. Lo que alguien pide guardar responde en las
  conversaciones, y no dentro de un trabajo en curso. Las fuentes guardadas permanecen estrictamente aisladas en
  `knowledge-base`: lo privado responde solo a esa persona en privado, lo grupal responde al grupo y a sus miembros
  actuales en privado, nada aparece en las fuentes del negocio, y olvidar un elemento o borrar a la persona, el grupo o
  el agente elimina sus pasajes.
- **Uso de un sitio registrado:** Un sitio se registra una sola vez con su dirección, inicio de sesión sellado opcional
  (usuario, contraseña y clave de autenticador, nunca expuestos al modelo), si atiende solo a `TEAM` o a `EVERYONE`, y
  hasta 4,000 caracteres de guía en texto libre indicando qué buscar o hacer allí. Cada persona recibe una sesión de
  navegador aislada: el agente consulta datos, envía formularios de una página o deja preguntas y vuelve después por la
  respuesta, trayendo el resultado a la misma conversación. Todo envío espera un visto bueno explícito para esa página,
  esos campos y ese botón, salvo que el dueño haya autorizado ese botón en la lista del sitio (y sigue esperando visto
  bueno si algún campo de texto libre incluye datos personales de quien pidió).

## Recordatorios, rutinas y próximos pasos en grupos

El service `reminders` sigue cuatro reglas diseñadas para conversaciones privadas y en grupo:

- **Grupo o privado:** Lo que nace en un grupo va al grupo, y lo privado queda en privado. Un recordatorio de grupo sin
  responsable llega en un único mensaje al grupo y nunca insiste. Un recordatorio asignado (y el aviso de asignación)
  también va al grupo nombrando al responsable; si insiste, las repeticiones van en privado solo al responsable. Quien
  no está en el grupo recibe lo suyo en privado. Las personas pueden pedir cambiar el destino (entre grupo y privado;
  sin responsable, solo quien lo creó puede moverlo a privado). Si Jarvix no puede escribir en el grupo, el responsable
  recibe un aviso privado.
- **Una alerta, un mensaje:** Cada alerta de recordatorio (en privado o en un grupo) sale como un único mensaje fijo
  con su título y notas, y la conversación sigue normalmente cuando la persona responde. Cuando insiste, Jarvix elige el
  próximo momento entre 15 minutos y 7 días adelante—también por la noche—respetando lo que la persona indique sobre
  horarios.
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

- **Con Jarvix Runtime:** Conecta el Service como servidor MCP de tu plataforma (y opcionalmente indica qué services usa
  cada agente en `services`). El Runtime reenvía el contexto en las cabeceras `x-jarvix-*`. Consulta [MCP](./mcp.md).
- **Sin Jarvix Runtime:** Llama al Service directamente desde tu backend o agente de IA por MCP con tu token Bearer
  OAuth y las cabeceras `x-jarvix-platform`, `x-jarvix-tenant` y `x-jarvix-agent`.

## Siguientes pasos

- Revisa todas las cabeceras `x-jarvix-*` en [MCP](./mcp.md).
- Consulta cómo se complementan Services y Capabilities en [Capabilities](./capabilities-overview.md).
