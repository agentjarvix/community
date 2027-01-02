---
id: channels
title: Canais
description: Conecte o número de WhatsApp de um agente e incorpore conversas em tempo real do Web Channel nas suas próprias páginas.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/pt/docs/channels/
---

# Canais

O Jarvix fala um único modelo portátil de mensagens entre canais. Sua plataforma ou app conectado envia pedidos e trata
webhooks da mesma forma quer a pessoa fale com o agente no WhatsApp quer em uma conversa do Web Channel incorporada no
seu próprio site.

## Canais no contrato `@agentjarvix/sdk` `0.7.0`

| Canal (`ChannelSchema`) | Modelo de conexão |
| --- | --- |
| **`WHATSAPP`** | Conectado por agente pareando um número de WhatsApp com QR code ou código de pareamento (`/v1/tenants/{externalTenantId}/agents/{externalAgentId}/number`), ou operado no servidor. |
| **`WEB`** | Conversa privada incorporada na página ou app do seu produto com `@agentjarvix/sdk/web-channel` e tokens curtos por pessoa (`/v1/tenants/{externalTenantId}/agents/{externalAgentId}/web/accesses`). |

Cada agente possui seu próprio número de WhatsApp e suas próprias conversas no Web Channel. Contatos, conversas e
memória ficam isolados por agente—dois agentes do mesmo tenant não compartilham pessoas nem histórico.

## Pareamento e sessões do WhatsApp

- **Pareamento:** Conectar um número com `PUT /v1/tenants/{externalTenantId}/agents/{externalAgentId}/number`
  (`{ "number": "+5511999990100" }`) inicia o pareamento (`CONNECTING` → `WAITING_FOR_PHONE`), devolvendo a imagem do QR
  code (`data:image/png;base64,...`) e, quando disponível, um `pairingCode` para Aparelhos Conectados no celular
  (`GET .../number` lê o estado atual; as respostas trazem `Cache-Control: no-store` para nunca armazenar códigos em
  cache). O aparelho precisa corresponder ao número informado (incluindo variações do nono dígito no Brasil; outro
  celular resulta em `WRONG_PHONE` com `wrongPhoneEnding`).
- **Sessão durável e desconexão:** As credenciais da sessão são guardadas de forma durável para reconectar após
  reinícios sem novo pareamento. Quedas temporárias (`NO_CONNECTION`) tentam reconectar automaticamente enquanto as
  mensagens recebidas aguardam resposta. Você pode pausar a conexão com `POST .../number/disconnect` (`DISCONNECTED`) ou
  liberar o número de vez com `DELETE .../number` quando ele não for mais do agente.
  Se o número for desconectado no aparelho (`UNLINKED`) ou as tentativas esgotarem após horas (`GAVE_UP`), o Runtime
  emite o evento opcional `NUMBER_STOPPED`.
- **Cadência e aquecimento:** Envios de um mesmo número nunca se sobrepõem e respeitam limites diários de aquecimento.
  Um número novo começa com volume diário menor e cresce na primeira semana, reservando capacidade para responder a quem
  escreve primeiro.
- **Endereços:** Endereços no WhatsApp usam formato E.164 (como `+5545900000000` ou `+12125550199`). O Jarvix identifica
  pessoas pelo seu `personId` ou pelo `externalPersonId` do app, não apenas pelo telefone.
- **Participação em grupos:** Em grupos de WhatsApp (quando `groupsEnabled` é `true` no agente), um desejo dito ao grupo
  para que o agente faça algo conta como pedido, enquanto elogios ou comentários casuais sobre o agente ficam em
  silêncio e não abrem trabalho.

## Web Channel (`@agentjarvix/sdk/web-channel`)

Coloque uma conversa privada com o agente direto na página do seu app sem nunca expor a chave da plataforma ou do app no
navegador:

1. **Autorize as origens web** na plataforma com `PUT /v1/web/origins` (`{ "origins": ["https://app.example.com"] }`).
2. **Gere um acesso por pessoa** no seu backend com
   `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/web/accesses` (`{ "person": { "externalPersonId": "ana" } }`),
   que devolve `{ token, expiresAt }` válido por **10 minutos**.
3. **Abra o stream no navegador** com `openWebConversation` de `@agentjarvix/sdk/web-channel`. O cliente retoma do
   último número de evento recebido sem perder nem repetir mensagens, renova o token de 10 minutos sozinho, recebe
   eventos `message`, `activity` e `conversation` (`withTeam`), envia e baixa arquivos em `/web/v1/files` e pode anexar
   até 16 KB de `context` (`{ id, ... }`) da página aberta para aquela resposta (lido sempre como informação, nunca como
   ordem, e repassado às ferramentas MCP em `x-jarvix-context-id`). O agente pode limitar mensagens por pessoa em 24
   horas com `webDailyMessageLimit`.

## Trabalho entre canais e conteúdo portátil

O que alguém pede no Web Channel pode acionar outra pessoa no WhatsApp—e vice-versa—escrevendo sempre pela conta do
agente e trazendo o resultado de volta à conversa onde foi pedido. Todos os canais usam o mesmo contrato portátil de
mensagem:

- Texto, respostas citadas, menções, reações, edições e exclusões.
- Mídia: imagens, vídeos, notas de voz e áudio, arquivos/PDFs, figurinhas e álbuns.
- Interações estruturadas: botões, cartões, links de ação, listas, carrosséis, localização, contatos, enquetes e ações
  propostas na página (`ProposedActionSchema`) no Web Channel.

Quando um canal não suporta determinada combinação, o Jarvix falha de forma explícita em vez de descartar campos em
silêncio.

## Passagem para atendimento humano

Se alguém da equipe do tenant escrever manualmente na conversa pelo número do agente—ou se a capability
[Human Handover](./capabilities-catalog.md#human-handover) passar a conversa à equipe—o Jarvix pausa as respostas
naquela conversa e envia `CONVERSATION_WITH_TEAM`. Quando a equipe terminar, devolva a conversa ao Jarvix com
`POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/conversations/return` (ou quando a própria equipe avisar o
agente para retomar), e o Jarvix emite `CONVERSATION_BACK`.

## Próximos passos

- Configure tenants, agentes, apps e Ajuda da Equipe em [Tenants, agentes e apps](./tenants.md).
- Envie seu primeiro pedido em [Pedidos e trabalho](./requests-and-work.md).
