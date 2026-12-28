---
id: write-a-capability
title: Escribir una capability
description: Crea y registra una capability en formato Agent Plugins con plugin.json, skills/work/SKILL.md y la API de capabilities.
kind: tutorial
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/es/docs/write-a-capability/
---

# Escribir una capability

Si sabes escribir buenas instrucciones para alguien de tu equipo, sabes escribir una capability de Jarvix. Siguen el
formato abierto **Agent Plugins** (`plugin.json` más `skills/{name}/SKILL.md`), con los metadatos de Jarvix bajo
`extensions["com.agentjarvix"]`.

## Dos archivos para una capability de la comunidad

Las capabilities de la comunidad usan esta estructura de dos archivos en formato Agent Plugins:

```text
encuesta-de-satisfaccion/
├── plugin.json
└── skills/
    └── work/
        └── SKILL.md
```

### 1. Describe la capability en `plugin.json`

```json
{
  "name": "encuesta-de-satisfaccion",
  "version": "0.1.0",
  "description": "Le pregunta al cliente, después de la atención, si quedó satisfecho, y devuelve la calificación y el comentario.",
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
Antes de cerrar el trabajo, pregúntale a la persona, en un mensaje corto, si el problema se resolvió
y qué calificación del 1 al 5 le daría. Si la calificación es 3 o menos, pregúntale qué se pudo hacer
mejor. Nunca insistas más de una vez. Pon la calificación y el comentario en el resumen del trabajo, con
las palabras de la persona.
```

## Registrar una capability de aplicación vía API

Tu aplicación también puede registrar capabilities solo de instrucciones directamente en
`PUT https://api.agentjarvix.com/v1/capabilities/{name}`, sin reiniciar el Runtime:

```bash
curl -X PUT https://api.agentjarvix.com/v1/capabilities/encuesta-de-satisfaccion \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "manifest": {
      "name": "encuesta-de-satisfaccion",
      "version": "0.1.0",
      "description": "Le pregunta al cliente, después de la atención, si quedó satisfecho, y devuelve la calificación y el comentario.",
      "extensions": {
        "com.agentjarvix": {
          "kind": "APPLICATION",
          "wakes": [{ "on": "MESSAGE", "scope": "ANY" }]
        }
      }
    },
    "instructions": {
      "work": {
        "text": "Antes de cerrar el trabajo, pregúntale a la persona, en un mensaje corto, si el problema se resolvió y qué calificación del 1 al 5 le daría. Si la calificación es 3 o menos, pregúntale qué se pudo hacer mejor. Nunca insistas más de una vez. Pon la calificación y el comentario en el resumen del trabajo, con las palabras de la persona.",
        "runs": ["WORK"]
      }
    }
  }'
```

Aquí el `kind` es `APPLICATION`, porque la capability es solo de tu app; en un `plugin.json` empaquetado es
`COMMUNITY`. `runs: ["WORK"]` hace que las instrucciones apliquen solo durante un trabajo, no en conversaciones
comunes.

Registrar no activa la capability: cada tenant activa las que quiera con `PATCH /v1/tenants/{externalTenantId}`.

## Referencia del manifiesto (`extensions["com.agentjarvix"]`)

- **Capabilities de aplicación (`kind: "APPLICATION"`):** declaran `wakes` (`{ on: "MESSAGE", scope: "PRIVATE" | "GROUP" | "ANY" }`)
  e `instructions` (hasta 100 archivos de instrucción, máximo 64 KB en total). Los valores válidos de `runs` son
  `CONVERSATION`, `WORK`, `COMPOSITION` y `CAPTURE` (por defecto `["CONVERSATION", "WORK", "COMPOSITION"]`).
- **Capabilities de núcleo y comunidad (`kind: "CORE" | "COMMUNITY"`):** admiten además `entry` (módulo de código),
  `settings` (JSON Schema), `wakes` (`MESSAGE`, `APPLICATION_FACT`, `TIMER`), `requires` (dependencias),
  `modelAliases`, `access` (`READ_CONVERSATION`, `READ_MEMORY`, `CALL_APPLICATION`, `NETWORK`), `opensWork`,
  `joinsOpenedWork` y `closesWithinLimits`.

## Publicar en el catálogo de la comunidad

Para proponer o publicar una capability de la comunidad (`kind: "COMMUNITY"`), abre una discusión en
[Ideas](https://github.com/agentjarvix/community/discussions/categories/ideas) en el repositorio `agentjarvix/community`.
Las capabilities de la comunidad se ejecutan en procesos aislados con versión fija y accesos declarados en `access`.
Ninguna capability puede contactar a quien pidió no ser contactado ni mezclar datos de tenants distintos.

## Siguientes pasos

- Consulta todos los endpoints de capabilities (`PUT /v1/capabilities/{name}`, `GET /v1/capabilities`,
  `GET /v1/capabilities/{name}`) en la [Referencia de la API](./api-reference.md).
- O pídele a tu agente de código que genere una con el prompt de [Usa tu agente de código](./coding-agent-skill.md).
