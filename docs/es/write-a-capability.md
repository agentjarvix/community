---
id: write-a-capability
title: Escribir una capability
description: Crea y registra una capability Agent Plugins con plugin.json, skills/work/SKILL.md y la API de Capabilities.
kind: tutorial
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/es/docs/write-a-capability/
---

# Escribir una capability

Si sabes escribir instrucciones claras para alguien de tu equipo, sabes escribir una capability de Jarvix. Las
capabilities siguen el formato abierto **Agent Plugins** (`plugin.json` más `skills/{name}/SKILL.md`), con los metadatos
propios de Jarvix en `extensions["com.agentjarvix"]`.

## Dos archivos para una capability comunitaria

Las capabilities comunitarias usan esta estructura de dos archivos de Agent Plugins:

```text
satisfaction-survey/
├── plugin.json
└── skills/
    └── work/
        └── SKILL.md
```

### 1. Describe la capability en `plugin.json`

```json
{
  "name": "satisfaction-survey",
  "version": "0.1.0",
  "description": "Cuando termina el servicio, pregunta al cliente si quedó satisfecho y devuelve la calificación y el comentario.",
  "extensions": {
    "com.agentjarvix": {
      "kind": "COMMUNITY",
      "runs": { "work": ["WORK"] }
    }
  }
}
```

### 2. Escribe las instrucciones en `skills/work/SKILL.md`

```markdown
Antes de cerrar el trabajo, pregunta en un mensaje corto si el problema quedó resuelto y qué nota
del 1 al 5 daría. Si la nota es 3 o menor, pregunta qué podría haber salido mejor. Nunca insistas
más de una vez. Incluye la nota y el comentario en el resumen del trabajo, con las palabras de la persona.
```

## Registrar una capability de plataforma por API

Tu plataforma también puede registrar capabilities hechas solo de instrucciones directamente en
`PUT $JARVIX_URL/v1/capabilities/{name}`, sin reiniciar el Runtime:

```bash
curl -X PUT "$JARVIX_URL/v1/capabilities/satisfaction-survey" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "manifest": {
      "name": "satisfaction-survey",
      "version": "0.1.0",
      "description": "Cuando termina el servicio, pregunta al cliente si quedó satisfecho y devuelve la calificación y el comentario.",
      "extensions": {
        "com.agentjarvix": {
          "kind": "PLATFORM",
          "wakes": [{ "on": "MESSAGE", "scope": "ANY" }]
        }
      }
    },
    "instructions": {
      "work": {
        "text": "Antes de cerrar el trabajo, pregunta en un mensaje corto si el problema quedó resuelto y qué nota del 1 al 5 daría. Si la nota es 3 o menor, pregunta qué podría haber salido mejor. Nunca insistas más de una vez. Incluye la nota y el comentario en el resumen del trabajo, con las palabras de la persona.",
        "runs": ["WORK"]
      }
    }
  }'
```

Aquí `kind` es `PLATFORM`, porque la capability pertenece únicamente a tu plataforma; en un `plugin.json` empaquetado,
`kind` es `COMMUNITY`. Definir `runs: ["WORK"]` limita las instrucciones a las ejecuciones de trabajos abiertos en lugar
de conversaciones comunes.

Registrar una capability no la activa sola—actívala por agente mediante
`PATCH /v1/tenants/{externalTenantId}/agents/{externalAgentId}` en `capabilities`.

## Referencia del manifiesto (`extensions["com.agentjarvix"]`)

- **Capabilities de plataforma (`kind: "PLATFORM"`):** declaran `wakes`
  (`{ on: "MESSAGE", scope: "PRIVATE" | "GROUP" | "ANY" }`) e `instructions` (hasta 100 entradas, 64 KB en total). Los
  valores admitidos en `runs` son `CONVERSATION`, `WORK`, `COMPOSITION` y `CAPTURE` (por defecto
  `["CONVERSATION", "WORK", "COMPOSITION"]`).
- **Capabilities del núcleo y de la comunidad (`kind: "CORE" | "COMMUNITY"`):** admiten además `entry` opcional (módulo
  de código que exporta `defineCapability` de `@agentjarvix/sdk/capability`), `settings` (JSON Schema 2020-12 de tipo
  `object`), `wakes` (`MESSAGE`, `APP_FACT`, `TIMER`), `requires` (dependencias), `modelAliases`, `access`
  (`READ_CONVERSATION`, `READ_MEMORY`, `CALL_APP` con `tools`, `NETWORK` con `hosts`), `opensWork`, `needsWork`,
  `joinsOpenedWork` y `closesWithinLimits`.

## Publicar en el catálogo de la comunidad

Para proponer o publicar una capability comunitaria (`kind: "COMMUNITY"`), abre una conversación en
[Ideas](https://github.com/agentjarvix/community/discussions/categories/ideas) dentro de `agentjarvix/community`. Las
capabilities comunitarias corren en procesos aislados con versiones fijadas y permisos `access` explícitos. Ninguna
capability puede escribir a quien pidió no ser contactado ni mezclar datos entre plataformas, tenants o agentes.

## Siguientes pasos

- Consulta todas las rutas de capabilities (`PUT /v1/capabilities/{name}`, `GET /v1/capabilities`,
  `GET /v1/capabilities/{name}` y `GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/capabilities`) en la
  [Referencia de API](./api-reference.md).
- O pide a tu agente de código que genere el esqueleto usando el prompt de
  [Usa tu agente de código](./coding-agent-skill.md).
