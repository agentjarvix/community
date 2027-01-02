---
id: what-is-jarvix
title: Qué es Jarvix
description: Conoce Jarvix Runtime, plataformas, tenants, agentes y apps, qué hace el agente de fábrica y la familia Jarvix.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/es/docs/what-is-jarvix/
---

# Qué es Jarvix

Jarvix es un runtime de agentes que habla con personas en nombre de tu producto o negocio hasta resolver un trabajo. Tu
aplicación envía un objetivo, una conversación única, un hecho o un mensaje. El agente lleva toda la conversación en
WhatsApp o en tus propias páginas web, espera días por respuestas cuando hace falta, pide visto bueno antes de
comprometerse y entrega el resultado estructurado con evidencia en tu webhook.

## Plataformas, tenants, agentes y apps

Jarvix organiza cada integración en cuatro piezas:

| Pieza | Qué es | Ejemplos |
| --- | --- | --- |
| **Plataforma** | Un producto que usa Jarvix Runtime y tiene sus propios clientes. | Un software para gimnasios, una plataforma de salud, Jarvix Assistant |
| **Tenant** | Un cliente de una plataforma. | Un gimnasio, una clínica, un municipio |
| **Agente** | Quien habla con las personas para un tenant. | El agente de recepción de ese gimnasio |
| **App** | Un sistema conectado a un tenant, con claves propias. | El sitio web o sistema de reservas de ese municipio |

- Una plataforma tiene muchos tenants, un tenant tiene **uno o más agentes** y un tenant puede conectar cualquier
  cantidad de apps. Cada uno pertenece solo al nivel superior, y cada plataforma y tenant está estrictamente aislado de
  los demás.
- **Compartido por los agentes del mismo tenant:** el conocimiento del negocio (fuentes de la Base de Conocimiento y
  Sitios registrados), las reglas confirmadas, el equipo que ayuda a responder o aprobar, las apps conectadas y el
  límite de uso del tenant.
- **Propio de cada agente:** nombre, tono, número de WhatsApp, horarios de contacto, capabilities activas, personas,
  grupos, conversaciones, trabajos y memoria (además de un límite de uso propio opcional). Dos agentes del mismo tenant
  nunca ven las personas ni las conversaciones del otro.
- **Alcance por app:** una app conectada actúa únicamente sobre los agentes de su tenant a los que recibió acceso.

## Pedido, conversación y resultado

1. **Tu plataforma o app envía un pedido** a
   `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests` con `kind` igual a `OBJECTIVE`,
   `CONVERSATION`, `FACT` o `MESSAGE`. Jarvix devuelve `{ work: [...], next: null }` (por ejemplo `work[0].workId` con
   `status: "OPEN"`, o `work: []` para `FACT` y `MESSAGE`).
2. **El agente lleva la conversación**, en privado o en grupos. Puede hablar con varias personas en paralelo por un
   mismo objetivo, dar seguimiento, negociar dentro de los límites declarados y emitir `APPROVAL_REQUESTED` cada vez que
   necesita un visto bueno.
3. **Jarvix cierra el trabajo** y entrega `WORK_CLOSED` en tu webhook con `outcome.result` (`RESOLVED`, `FAILED` o
   `CANCELLED`), `outcome.evidence` y `outcome.data` conforme a tu `resultSchema`.

Todo trabajo tiene solo dos estados: `OPEN` y `CLOSED`.

## Qué hace el agente de fábrica

- **Trabajo con varios contactos y memoria duradera:** Habla en privado con las personas indicadas y con varias en
  paralelo por un objetivo (hasta `maximumActiveContacts`, por defecto `3`), conserva memoria por persona
  (`memoryEnabled`, por defecto `true`) que se actualiza cuando cambian los hechos y se borra a pedido, y sobrevive a
  reinicios en esperas de varios días.
- **Base de Conocimiento con fuente citada:** Lee sitios enteros registrados—incluidas páginas renderizadas por script y
  los PDFs, documentos Word y hojas de cálculo a los que enlaza el sitio—junto con PDFs, fotos, audios transcritos y
  notas enviadas por el dueño. Cada respuesta proviene estrictamente de los pasajes encontrados y nombra su fuente, sin
  inventar datos faltantes. Cuando `keptDocuments` está activo en el agente, una persona o un grupo también puede pedir
  en el chat que guarde documentos y enlaces propios (hasta `keptDocumentsLimit`, por defecto `50`) y recibir respuestas
  con fuente citada después en sus propias conversaciones (no dentro de un trabajo en curso).
- **Sitios registrados:** Utiliza sitios web registrados por el dueño (con inicio de sesión sellado opcional y un texto
  libre que explica qué consultar o hacer allí) en un navegador aislado por persona. Consulta datos, deja preguntas en
  el sitio y vuelve a revisar cuando las respuestas tardan, y espera un visto bueno explícito antes de enviar cualquier
  formulario, salvo que el dueño haya autorizado ese botón en la lista del sitio. Cuando `sitesByConversation` está
  activo en el agente, una persona también puede pedir en el chat que use un sitio indicado por ella (esperando siempre
  su visto bueno antes de enviar datos).
- **Ayuda del Equipo:** Cuando un cliente pregunta algo que el agente no sabe—incluso sin ninguna app conectada—el
  agente avisa que lo va a consultar, pregunta a la persona indicada del equipo del tenant (sin datos personales de
  quien preguntó) y lleva la respuesta de vuelta a la conversación.
- **Controles del agente:** Opciones por agente para asumir trabajos (`workEnabled`), recordar personas
  (`memoryEnabled`), participar en grupos (`groupsEnabled`), exigir aprobaciones (`approvalEnabled`), hablar en nombre
  del negocio o de quien pidió (`speaksFor`) y elegir a quién responder en privado (`answers`: `ANYONE`, `NAMED` o
  `REGISTERED`).

## Las reglas del negocio siguen siendo tuyas

Quién decide, a quién contactar después, tras cuánto tiempo y qué acciones requieren visto bueno pertenecen a tu
plataforma, al tenant o a la app—nunca los inventa el modelo. Expresas esas reglas como reglas confirmadas del tenant,
opciones del agente, campos de cada pedido o una capability de plataforma hecha de instrucciones. Cuando falta una regla
durante un trabajo de app, Jarvix pregunta mediante `QUESTION_ASKED` (y recurre al equipo del tenant si la app responde
`{ "unknown": true }` o no contesta a tiempo).

## La familia Jarvix

| Componente | Rol | Licencia y disponibilidad |
| --- | --- | --- |
| **Jarvix (Jarvix Runtime)** | El runtime de agentes alojado. | Código cerrado. Servicio alojado (IA incluida, pago por uso). |
| **[Jarvix SDK](https://github.com/agentjarvix/jarvix-sdk)** | Contratos, esquemas Zod, cliente del Web Channel, verificación de webhooks y utilidades de acceso (`@agentjarvix/sdk`). | Código abierto (Apache-2.0; `npm install @agentjarvix/sdk`), PRs bienvenidos. |
| **[Jarvix Capabilities](https://github.com/agentjarvix/jarvix-capabilities)** | Paquetes modulares con lo que el agente sabe hacer: trabajar con personas, entender al dueño y su negocio y actuar en el mundo real (formato Agent Plugins). | Código abierto (Apache-2.0), PRs bienvenidos. |
| **[Jarvix Services](https://github.com/agentjarvix/jarvix-services)** | Servicios MCP multi-tenant para ciudades, proveedores, recordatorios, finanzas, base de conocimiento y navegador web. | Código abierto (Apache-2.0), PRs bienvenidos. |
| **Jarvix Assistant** | Asistente personal en WhatsApp construido sobre Jarvix Runtime (un tenant y un agente atendiendo a muchas personas). | Producto. |

## Estándares abiertos

Jarvix se apoya en protocolos abiertos para no atar tu arquitectura a un único framework:

- **REST + Standard Webhooks** para pedidos del backend y entrega firmada de eventos.
- **MCP** (Model Context Protocol) para llamar a cada agente como servidor MCP y permitir que Jarvix llame a tus herramientas MCP o a los Jarvix Services.
- **A2A** (Agent-to-Agent) con descubrimiento de Agent Card y delegación de tareas JSON-RPC por agente.
- **Claves de app y OAuth 2.0** — pega la clave de una app conectada directamente en servidores y herramientas, o intercambia credenciales por JWTs Bearer de 10 minutos.
- **Agent Plugins** (`plugin.json` + `skills/`) para capabilities.

## Siguientes pasos

- Sigue el [Inicio rápido](./quickstart.md) para crear un tenant y un agente, enviar un objetivo y verificar tu webhook.
- O pasa directo a [Usa tu agente de código](./coding-agent-skill.md) para integrar Jarvix en tu app con un prompt.
