---
id: capabilities-catalog
title: Catálogo de capabilities
description: Referencia de las capabilities de Jarvix para trabajar con personas, entender al dueño y su negocio y actuar en el mundo real.
kind: reference
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/es/docs/capabilities-catalog/
---

# Catálogo de capabilities

Las capabilities de Jarvix son paquetes modulares que reúnen lo que el agente sabe hacer en tres frentes: **trabajar
con personas**, **entender al dueño y su negocio** y **actuar en el mundo real**. Cada tenant activa solo las
capabilities que necesita.

Conversar con varias personas por un mismo objetivo forma parte del propio Runtime (controlado por
`maximumActiveContacts` en el tenant) y no es una capability.

## Trabajar con personas

### Follow-up

Vuelve a escribir por cuenta propia en el momento adecuado cuando alguien no respondió o cuando un trabajo abierto
requiere atención. El ritmo y los límites de insistencia siguen la configuración del tenant o del pedido, insistiendo
como máximo tres veces sin respuesta. Un follow-up sobre una persona que nació en un grupo va a ese grupo mientras la
persona siga allí (si no, en privado, y se puede cambiar de lugar a pedido en ambos sentidos). Cuando un caso pasa a
una nueva fecha, el nuevo follow-up reemplaza los follow-ups programados para la fecha anterior, mientras se conservan
los compromisos sobre otros temas del mismo caso. No insiste en trabajos abiertos por `Delegated Conversations`.

### Delegated Conversations

Permite que alguien en una conversación pida a Jarvix avisar, preguntar o acordar algo con otra persona (por ejemplo,
"avísale a Lucas que el ensayo pasó a las 8 p. m."). Abre un trabajo propio y reporta el resultado—así como cualquier
respuesta tardía tras el cierre—al lugar donde se pidió (al grupo si se pidió allí, o en privado).

### Notice with Confirmation

Envía el mismo aviso a una lista de personas—con el nombre de cada una en el saludo—y sigue quién confirmó
(`CONFIRMED`), quién no puede (`CANNOT`) y quién falta por responder mediante eventos `PARTICIPANT_CHANGED`.

### Interview

Conversa de forma natural para recopilar información estructurada solicitada por tu aplicación (como datos de registro
u onboarding). Pregunta solo lo que falta, poco a poco, aprovecha lo que la persona ya dijo y nunca inventa datos.

### Negotiation

Permite que Jarvix cierre una oferta con la otra parte sin volver a preguntar cuando se mantiene dentro de los límites
preaprobados (por ejemplo, `capabilitySettings: { negotiation: { limits: "Hasta MX$13,000" } }`). Sin ella activa,
Jarvix siempre muestra la oferta exacta y espera un visto bueno explícito. Jarvix nunca revela tu límite de negociación
a la otra parte.

### Human Handover

Pasa una conversación a alguien del equipo del tenant siguiendo estrictamente las reglas de tu app: cuándo pasarla, a
quién, quién sigue y quién puede devolverla. Emite `CONVERSATION_WITH_TEAM` con un resumen para el equipo y guarda
silencio hasta que la conversación regresa (`CONVERSATION_BACK`).

### Images

Responde con una imagen lista—como una lista, tabla o gráfica—cuando un resumen visual se lee mejor que texto plano en
el chat.

## Entender al dueño y su negocio

### Información del negocio

Responde con lo que el dueño y el equipo autorizado registraron sobre el negocio: horarios, precios, documentos,
políticas y reglas (como descuentos máximos). Busca hechos y documentos cuando hace falta, mantiene las reglas siempre
presentes y pregunta a tu aplicación los datos cambiantes, como horarios libres.

Al estudiar los sitios y documentos del negocio (**Business Knowledge**), el estudio corre en dos pasadas (páginas
principales como inicio, quiénes somos y precios primero, y el resto después), verifica cada afirmación contra su
pasaje citado exacto y mantiene las propuestas aparte hasta que el dueño las confirme (los límites de valor nunca se
toman de una página sin preguntar). Con varios pods del Runtime en paralelo, solo un pod ejecuta un estudio a la vez,
otro retoma desde las partes sin leer si el primero se detiene, y desactivar el tenant detiene un estudio en curso de
forma limpia.

### Media Reading

Escucha notas de voz y audios, analiza fotos y lee PDFs enviados en las conversaciones. Cuando está desactivada en un
tenant, Jarvix avisa que solo lee texto.

### Aprendizaje

Aprende de los resultados registrados cómo prefiere trabajar el dueño y qué funciona mejor en su negocio—preferencias de
enfoque, horarios y qué preguntar antes—manteniéndose aislado en el tenant y sin dispensar nunca las aprobaciones
exigidas.

## Actuar en el mundo real

### Web Search

Busca información pública en internet durante una conversación cuando necesita datos que no están en tu app ni en los
services conectados.

### Navegador

Actúa en sitios web por la persona, incluso sin API: obtiene duplicados de facturas, agenda turnos en organismos
públicos, abre tickets con empresas de servicios o sigue envíos.

### Llamadas

Llama a servicios que solo atienden por teléfono, como líneas de atención al cliente: recorre menús, espera en línea,
gestiona transferencias y devuelve el resumen con número de protocolo.

### Correo electrónico

Lee facturas, comprobantes y protocolos que llegan por correo y escribe a empresas en nombre de la persona.

### Agenda

Coloca directamente en la agenda de la persona lo que se acordó, como la visita de un técnico o una reunión.

### Compras y pagos

Compra una pieza o paga un servicio en nombre de la persona con su aprobación explícita, devolviendo el comprobante
como evidencia.

### Señales del mundo

Sigue señales externas a la conversación—como pronósticos del tiempo, avisos de servicios públicos, vencimientos o
ciclos de mantenimiento aprendidos—y actúa de forma proactiva en los trabajos abiertos que se ven afectados.

## Siguientes pasos

- Aprende cómo se activan y aíslan las capabilities en [Capabilities](./capabilities-overview.md).
- Crea tu propia capability en [Escribir una capability](./write-a-capability.md).
