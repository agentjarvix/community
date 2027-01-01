---
id: capabilities-catalog
title: Catálogo de capabilities
description: Referencia de las capabilities de Jarvix para trabajar con personas, entender al dueño y su negocio y actuar en el mundo real.
kind: reference
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/es/docs/capabilities-catalog/
---

# Catálogo de capabilities

Las capabilities de Jarvix son paquetes modulares que reúnen lo que un agente sabe hacer en tres frentes: **trabajar con
personas**, **entender al dueño y su negocio** y **actuar en el mundo real**. Cada agente activa solo las capabilities
que necesita.

Conversar con varias personas por un mismo objetivo (`maximumActiveContacts` en el agente) y preguntar al equipo del
tenant cuando el agente no sabe una respuesta (**Ayuda del Equipo**) forman parte del propio Runtime y no son
capabilities.

## Trabajar con personas

### Follow-up

Vuelve a escribir por cuenta propia en el momento adecuado cuando alguien no respondió o cuando un trabajo abierto
requiere atención. El agente o el pedido define el ritmo y el límite de insistencia; sin una elección, Follow-up envía
como máximo tres mensajes más después del primero sin respuesta. Un follow-up sobre una persona que nació en un grupo va
a ese grupo mientras la persona siga allí (si no, en privado, y se puede cambiar de lugar a pedido en ambos sentidos).
Cuando un caso pasa a una nueva fecha, el nuevo follow-up reemplaza los follow-ups programados para la fecha anterior,
mientras se conservan los compromisos sobre otros temas del mismo caso. No insiste en trabajos abiertos por
`Delegated Conversations`, salvo configuración en contrario.

### Delegated Conversations

Permite que alguien en una conversación pida a Jarvix avisar, preguntar o acordar algo con otra persona (por ejemplo,
"avísale a Lucas que el ensayo pasó a las 8 p. m."). Abre un trabajo propio y reporta el resultado—así como cualquier
respuesta tardía tras el cierre—al lugar donde se pidió (al grupo si se pidió allí, o en privado).

### Notice with Confirmation

Envía el mismo aviso a una lista de personas—con el nombre de cada una en el saludo—y sigue quién confirmó
(`CONFIRMED`), quién no puede (`CANNOT`) y quién falta por responder mediante eventos `PARTICIPANT_CHANGED`.

### Interview

Conversa de forma natural para recopilar información estructurada solicitada por tu aplicación (como configuración de un
agente o datos de registro). Pregunta solo lo que falta, poco a poco, aprovecha lo que la persona ya dijo y nunca
inventa datos.

### Negotiation

Permite que Jarvix cierre una oferta con la otra parte sin volver a preguntar cuando se mantiene dentro de los límites
preaprobados (por ejemplo, `capabilitySettings: { negotiation: { limits: "Hasta USD 3,000" } }`). Sin ella activa,
Jarvix siempre muestra la oferta exacta y espera un visto bueno explícito. Jarvix nunca revela tu límite de negociación
a la otra parte.

### Human Handover

Pasa una conversación a alguien del equipo del tenant siguiendo estrictamente las reglas configuradas: cuándo pasarla, a
quién, quién sigue y quién puede devolverla. Emite `CONVERSATION_WITH_TEAM` con un resumen para el equipo y guarda
silencio hasta que la conversación regresa (`CONVERSATION_BACK`).

### Images

Responde con una imagen lista—como una lista, tabla o gráfica—cuando un resumen visual se lee mejor que texto plano en
el chat.

## Entender al dueño y su negocio

### Información del negocio

Responde con lo que el dueño y el equipo autorizado registraron para el tenant: reglas confirmadas del negocio (siempre
presentes en el contexto del agente) y pasajes buscados en el service [`knowledge-base`](./services-overview.md)—que lee
sitios enteros registrados, los PDFs, documentos Word y hojas de cálculo a los que enlazan esos sitios, archivos
enviados por el dueño (PDFs, fotos y audios transcritos) y notas del equipo. Cada respuesta nombra su fuente y nunca
inventa datos; cuando los documentos no responden, el agente lo indica (o pregunta al equipo mediante Ayuda del Equipo /
dirige a `notFoundPlace`), y los datos cambiantes en vivo, como horarios libres, se consultan a tu app.

### Media Reading

Escucha notas de voz y audios, analiza fotos y lee PDFs enviados en las conversaciones. Cuando está desactivada en un
agente, Jarvix avisa que solo lee texto.

### Aprendizaje

Aprende de los resultados registrados cómo prefiere trabajar el dueño y qué funciona mejor en su negocio—preferencias de
enfoque, horarios y qué preguntar antes—manteniéndose aislado y sin dispensar nunca las aprobaciones exigidas.

## Actuar en el mundo real

### Web Search

Busca información pública en internet durante una conversación cuando el agente necesita datos que no están en tu app ni
en los services conectados.

### Navegador

Trabaja con los sitios web que el dueño registró para el tenant (impulsado por el service
[`web-browser`](./services-overview.md)), incluso cuando esos sistemas no tienen API. Cada sitio registrado combina su
dirección, un inicio de sesión sellado opcional (usuario, contraseña y clave de autenticador, nunca expuestos al
modelo), quién puede usarlo (`TEAM` o `EVERYONE`) y un texto de guía que indica qué buscar o hacer allí. Cada persona
tiene un navegador aislado: el agente busca información, hace preguntas o completa formularios de una página, vuelve a
revisar cuando una respuesta en el sitio tarda horas o días y lleva el resultado a la misma conversación. Antes de
enviar algo en un sitio, espera un visto bueno explícito para esa página, esos valores y ese botón—salvo que el dueño
haya autorizado ese botón en la lista del sitio (e incluso así, un campo de texto libre con datos personales de quien
pidió sigue esperando visto bueno).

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
