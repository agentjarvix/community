<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/jarvix-logo-dark.svg">
    <img src="./assets/jarvix-logo-light.svg" alt="Jarvix" height="56">
  </picture>
</p>

# Jarvix: el runtime de agentes de IA que resuelve las cosas con personas

[English](README.md) · [Português](README.pt-BR.md) · **Español**

Dale a tu app un agente que resuelve las cosas con personas. Tu software ya sabe trabajar con datos y sistemas.
Ahora también sabe trabajar con personas.

Tu app envía un objetivo. Jarvix conversa con quien haga falta por **WhatsApp, Telegram, Microsoft Teams, Slack y
Discord**, insiste, negocia, pide tu OK antes de cerrar y devuelve el resultado a tu webhook, con la evidencia.

**[agentjarvix.com](https://agentjarvix.com/es/)** · [Para devs](https://agentjarvix.com/es/desarrolladores/) ·
[Documentación](https://agentjarvix.com/es/docs/) · [Capacidades](https://agentjarvix.com/es/capacidades/) ·
[Servicios](https://agentjarvix.com/es/servicios/) · [Discusiones](https://github.com/agentjarvix/community/discussions) ·
[contact@agentjarvix.com](mailto:contact@agentjarvix.com)

**[Pide acceso →](https://agentjarvix.com/es/#acesso)** Las cuentas del servicio alojado se abren por orden de llegada.

<picture>
  <source media="(max-width: 700px) and (prefers-color-scheme: dark)" srcset="./assets/hero-dark-mobile.png">
  <source media="(max-width: 700px)" srcset="./assets/hero-light-mobile.png">
  <source media="(prefers-color-scheme: dark)" srcset="./assets/hero-dark.png">
  <img src="./assets/hero-light.png" width="100%" alt="Una app le envía a Jarvix el objetivo 'Encuentra quién cubra la guardia del sábado, de 19 h a 7 h'. Jarvix habla con 15 médicos a la vez, una conversación con cada uno, por WhatsApp, Telegram y Teams. El Dr. Lee no puede, el Dr. Okafor está de viaje y la Dra. Marina confirma. Jarvix devuelve WORK_CLOSED al webhook de la app: guardia cubierta por la Dra. Marina, 15 contactados, 4 respondieron, con su confirmación como evidencia. La imagen está en inglés.">
</picture>

## Lo que hace Jarvix

Responder preguntas lo hace cualquier bot. Jarvix resuelve lo que depende de varias personas, de unos días de
conversación y de tu OK.

| Objetivo que envía la app | Lo que pasa | Lo que vuelve |
|---|---|---|
| "Encuentra quién cubra la guardia del sábado, de 19 h a 7 h." | Jarvix habla con 15 médicos a la vez, una conversación con cada uno. Cuando el primero acepta, confirma con él y avisa a los demás que el turno ya está cubierto. | "La Dra. Marina confirmó la guardia. 15 contactados, 4 respondieron." Con su confirmación. |
| "Consigue tres presupuestos para remodelar la recepción, hasta $70,000, y negocia." | Pide presupuesto a varios proveedores, mantiene cada propuesta por separado, negocia dentro de tu límite y pide tu OK con las condiciones exactas. | "Cerrado con Obra Segura por $62,500, en 3 pagos. Aprobaste a las 14:12." Con las tres propuestas. |
| "Averigua quién puede cambiar el servidor de la oficina esta semana y dale seguimiento." | Pregunta al equipo y a los proveedores quién puede, acuerda día y hora, insiste cuando se atrasa y verifica al final. | "Servidor cambiado el jueves por Rafael. Confirmó y mandó una foto." Con la evidencia. |

Los datos y los sistemas ya tienen API. Las personas, no. Jarvix es la API para la parte del trabajo que depende de
personas.

## Cómo se conecta tu app

```mermaid
flowchart LR
    app["Tu app"]
    subgraph ways["Tres entradas"]
        rest["API REST + webhooks"]
        mcp["MCP"]
        a2a["A2A"]
    end
    jarvix(["Jarvix Runtime"])
    channels["WhatsApp · Telegram · Teams<br/>Slack · Discord"]
    people(("Personas"))
    app --> rest & mcp & a2a
    rest & mcp & a2a --> jarvix
    jarvix <--> channels <--> people
    jarvix -. "WORK_CLOSED: resultado + evidencia, firmado" .-> app
    classDef jx fill:#FF4D17,stroke:#FF4D17,color:#111110
    class jarvix jx
```

| | |
|---|---|
| **API REST + webhooks** | Envía un objetivo y recibe eventos firmados (`WORK_CLOSED`, con el resultado y la evidencia). [Inicio rápido](https://agentjarvix.com/es/docs/quickstart/) · [Webhooks](https://agentjarvix.com/es/docs/webhooks/) |
| **MCP** | Tu agente de código o tu app de IA le pasa conversaciones a Jarvix como una herramienta. [Guía de MCP](https://agentjarvix.com/es/docs/mcp/) |
| **A2A** | De agente a agente: tu agente le delega a Jarvix la parte humana del trabajo. [Guía de A2A](https://agentjarvix.com/es/docs/a2a/) |

Multi-tenant desde el primer día: mandatos, aprobaciones, memoria por persona y por grupo, un agente por app. Por la
API, tu app gestiona sus clientes (tenants), las personas y grupos de cada uno y el trabajo.

## Un trabajo, de principio a fin

```mermaid
sequenceDiagram
    participant App as Tu app
    participant J as Jarvix
    participant P as Personas
    participant O as Tú (el dueño)
    App->>J: Objetivo: meta, plazo, resultSchema
    J->>P: Abre una conversación con cada persona
    P-->>J: Respuestas, propuestas, preguntas
    Note over J,P: Espera días si hace falta e insiste cuando alguien no responde
    J->>O: Pide tu OK con las condiciones exactas
    O-->>J: Aprobado
    J->>P: Confirma con el elegido y cierra los demás contactos
    J-->>App: WORK_CLOSED: resultado en tu formato, con la evidencia
```

## Un ejemplo corto

Para entrar, [pide acceso](https://agentjarvix.com/es/#acesso). Tu cuenta trae una clave de la aplicación, usada como
`JARVIX_TOKEN`, y el secreto que firma tus webhooks. Luego envía un objetivo:

```bash
curl -X POST "$JARVIX_URL/v1/tenants/gimnasio-norte/agents/recepcion/requests" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "kind": "OBJECTIVE",
    "externalTenantId": "gimnasio-norte",
    "externalAgentId": "recepcion",
    "externalRequestId": "pintura-fachada",
    "goal": "Consigue tres presupuestos para pintar la fachada antes del viernes",
    "onBehalfOf": {
      "externalPersonId": "duena-del-gimnasio",
      "name": "Lucía Gómez",
      "addresses": [{ "channel": "WHATSAPP", "address": "+12125550199" }]
    },
    "resultSchema": {
      "type": "object",
      "properties": {
        "quotes": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": { "provider": { "type": "string" }, "price": { "type": "number" } },
            "required": ["provider", "price"]
          }
        }
      },
      "required": ["quotes"]
    }
  }'
```

Jarvix encuentra a los pintores con el servicio de prestadores, o los listas tú en `people`. Cuando el trabajo termina,
tu webhook recibe un `WORK_CLOSED` firmado (aquí resumido), con el resultado en `payload.work.outcome`:

```json
{
  "event": "WORK_CLOSED",
  "workId": "0193f1a2-7c4e-7b1d-9a5e-3f2b8c6d4e10",
  "payload": {
    "work": {
      "status": "CLOSED",
      "outcome": {
        "result": "RESOLVED",
        "evidence": { "type": "PARTICIPANT_CONFIRMATION" },
        "data": {
          "quotes": [
            { "provider": "Pinturas Brillo", "price": 2400 },
            { "provider": "Colores del Sur", "price": 2850 },
            { "provider": "Fachada Nueva", "price": 2990 }
          ]
        }
      }
    }
  }
}
```

Otros campos dan forma al trabajo: `people` (con quién hablar), `approver` (quién da el OK), `capabilitySettings`
(límites, como hasta dónde llega una negociación) y `deadline`. Con cuántas personas habla Jarvix a la vez es una
configuración del tenant, `maximumActiveContacts`. El [inicio rápido](https://agentjarvix.com/es/docs/quickstart/) va
del tenant a la verificación de la firma, y [Pedidos y trabajo](https://agentjarvix.com/es/docs/requests-and-work/)
explica mandatos, aprobaciones y cambios.

## Cómo se ve una conversación

<picture>
  <source media="(max-width: 700px) and (prefers-color-scheme: dark)" srcset="./assets/conversation-dark-mobile.png">
  <source media="(max-width: 700px)" srcset="./assets/conversation-light-mobile.png">
  <source media="(prefers-color-scheme: dark)" srcset="./assets/conversation-dark.png">
  <img src="./assets/conversation-light.png" width="100%" alt="Dos conversaciones de un gimnasio inventado, Momentum Fitness. En la primera, por WhatsApp, Jarvix le pide a Hudson Coatings pintar la fachada antes del viernes; piden US$ 640, Jarvix pide US$ 550, ofrecen US$ 570 y Jarvix acuerda, sujeto al OK del dueño. Nota: pidieron US$ 640, límite US$ 600, acordado en US$ 570, esperando tu OK. En la segunda, por Telegram, Jarvix le envía a Sam, el dueño, tres presupuestos: Brightline US$ 480, Hudson US$ 570, Main Street US$ 595. Sam elige Hudson, y Jarvix confirma US$ 570 desde mañana a las 8 y envía el resultado a la app, con la evidencia. La imagen está en inglés.">
</picture>

Momentum Fitness, Hudson Coatings y Sam son inventados. Jarvix negocia dentro del límite que diste, pide tu OK con las
condiciones exactas y guarda cada presupuesto como evidencia.

## Capacidades y servicios

```mermaid
flowchart TB
    agent(["Tu agente Jarvix"])
    subgraph caps["Capacidades: lo que sabe hacer"]
        people["Trabajar con personas<br/>seguimiento · aviso con confirmación · entrevista<br/>negociación · conversaciones delegadas · pasar al equipo · imágenes"]
        business["Entender al dueño y el negocio<br/>información del negocio · lectura de medios · aprendizaje"]
        world["Actuar en el mundo real<br/>búsqueda en internet · computadora propia · llamadas · correo<br/>agenda · compras y pagos · señales del mundo"]
    end
    subgraph svcs["Servicios: temas listos por MCP"]
        services["recordatorios · finanzas · prestadores de servicios · ciudades del mundo"]
    end
    agent --> people & business & world
    agent --> services
    classDef jx fill:#FF4D17,stroke:#FF4D17,color:#111110
    class agent jx
```

**Las capacidades** son lo que el agente sabe hacer, en tres frentes:
- **Trabajar con personas:** seguimiento, aviso con confirmación, entrevista, negociación, conversaciones delegadas,
  pasar al equipo e imágenes.
- **Entender al dueño y el negocio:** información del negocio, lectura de medios (audios, fotos y PDF) y aprendizaje.
- **Actuar en el mundo real:** búsqueda en internet, computadora propia (aislada por cliente y por persona, se cobra
  aparte), llamadas, correo electrónico, agenda, compras y pagos, y señales del mundo.

Cada agente enciende y apaga las capacidades para cada cliente de tu app. Son skills potenciadas: instrucciones más
herramientas, disparadores, límites, aprobación y resultado tipado, en el formato abierto Agent Plugins.
[Mira el catálogo](https://agentjarvix.com/es/capacidades/).

**Los servicios** conocen un tema y ofrecen funciones listas por MCP: recordatorios, finanzas, prestadores de servicios
y ciudades del mundo. Jarvix los llama solo, y cualquier agente que hable MCP también puede usarlos.
[Mira los servicios](https://agentjarvix.com/es/servicios/).

## Alojado

Sin servidores y sin claves de proveedores de IA: la IA viene incluida. Pagas por lo que usas.

## Partes abiertas

| Proyecto | Qué es | Estado |
|---|---|---|
| **[Jarvix SDK](https://github.com/agentjarvix/jarvix-sdk)** | Contratos y tipos para integrar y para escribir capacidades. `npm i @agentjarvix/sdk` | Código abierto (Apache-2.0) |
| **[Jarvix Capabilities](https://github.com/agentjarvix/jarvix-capabilities)** | Lo que el agente sabe hacer, en el formato abierto Agent Plugins. | Código abierto (Apache-2.0) |
| **[Jarvix Services](https://github.com/agentjarvix/jarvix-services)** | Servicios MCP listos: ciudades, prestadores, recordatorios, finanzas. Funcionan con cualquier agente. | Código abierto (Apache-2.0) |
| **[Jarvix Docs](docs/)** | La fuente de la documentación pública. | Público |

El Jarvix Runtime es de código cerrado y corre alojado.

## Hecho con Jarvix

- **[Jarvix Asistente](https://agentjarvix.com/es/asistente/)**: un asistente personal en WhatsApp que resuelve
  problemas del día a día, guarda recordatorios y anota gastos. [Háblale por WhatsApp](https://wa.me/554531978883).
- **[Keuron](https://keuron.ai)**: avisa a un médico tras otro cuando aparece un hallazgo crítico, hasta que alguien lo
  toma.
- **[Asaph](https://agentasaph.com)**: confirma por WhatsApp quién juega el domingo y avisa a los demás.
- **Treinaldo**: envía recordatorios de cuota, confirma clases y responde a quien quiere
  entrenar.
- **[Epeople](https://epeople.com.br)**: lleva Jarvix a sus productos de salud.
- **[Kavor](https://agentkavor.com)**: espacio visual para agentes de código; a través de Jarvix, los agentes te hablan
  por WhatsApp.

## Participa

| Si quieres… | Ve a |
|---|---|
| Pedir lo que tu app necesita que Jarvix haga | [Pedido de una app](https://github.com/agentjarvix/community/issues/new?template=app-request.yml) |
| Dejar que tu agente de código abra pedidos y reportes de bug | [Pide a Jarvix desde tu agente de código](https://agentjarvix.com/es/docs/coding-agent-skill/#pide-a-jarvix-desde-tu-agente-de-c%C3%B3digo) |
| Sugerir una idea y discutirla | [Ideas](https://github.com/agentjarvix/community/discussions/categories/ideas) |
| Preguntar cómo funciona algo | [Preguntas y respuestas](https://github.com/agentjarvix/community/discussions/categories/q-a) |
| Mostrar lo que hiciste con Jarvix | [Muestra lo que hiciste](https://github.com/agentjarvix/community/discussions/categories/show-and-tell) |
| Reportar un problema que se puede reproducir | [Reporte de bug](https://github.com/agentjarvix/community/issues/new?template=bug-report.yml) |
| Señalar un error o algo que falta en la documentación | [Documentación](https://github.com/agentjarvix/community/issues/new?template=documentation.yml) |
| Seguir las novedades | [Anuncios](https://github.com/agentjarvix/community/discussions/categories/announcements) |
| Reportar una vulnerabilidad | [Reporte privado de vulnerabilidad](https://github.com/agentjarvix/community/security/advisories/new) |

Una idea abierta empieza en las Discusiones, donde otras personas suman contexto y votan. Una necesidad concreta va al
formulario de pedido. Los reportes de seguridad siempre son privados. Los formularios están en inglés, y puedes
escribir en español. Mira cómo avanza un pedido en [CONTRIBUTING.md](CONTRIBUTING.md).

## Léelo en tu idioma

| | English | Português | Español |
|---|---|---|---|
| Sitio | [agentjarvix.com/en](https://agentjarvix.com/en/) | [agentjarvix.com/pt](https://agentjarvix.com/pt/) | [agentjarvix.com/es](https://agentjarvix.com/es/) |
| Para devs | [Developers](https://agentjarvix.com/en/developers/) | [Desenvolvedores](https://agentjarvix.com/pt/desenvolvedores/) | [Desarrolladores](https://agentjarvix.com/es/desarrolladores/) |
| Documentación | [Docs](https://agentjarvix.com/en/docs/) | [Documentação](https://agentjarvix.com/pt/docs/) | [Documentación](https://agentjarvix.com/es/docs/) |
| Inicio rápido | [Quickstart](https://agentjarvix.com/en/docs/quickstart/) | [Início rápido](https://agentjarvix.com/pt/docs/quickstart/) | [Inicio rápido](https://agentjarvix.com/es/docs/quickstart/) |

Para agentes de IA y agentes de código: [llms.txt](https://agentjarvix.com/llms.txt) ·
[llms-full.txt](https://agentjarvix.com/llms-full.txt) · cada página también tiene una versión en Markdown.

## Sobre este repositorio

Este es el espacio público de la comunidad de Jarvix: ideas, pedidos, bugs, preguntas y anuncios. El código del Jarvix
Runtime es cerrado y se mantiene aparte. La fuente de la documentación también está aquí, en [`docs/`](docs/).

Antes de participar, lee [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md),
[SUPPORT.md](SUPPORT.md) y [SECURITY.md](SECURITY.md). Todo lo que se publica aquí es público: nunca incluyas datos de
clientes, teléfonos, credenciales ni direcciones internas.

