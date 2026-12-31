---
id: channels
title: Canais
description: Conecte WhatsApp (oficial e Web), Telegram, Microsoft Teams, Slack e Discord e mantenha as sessões dos tenants saudáveis.
kind: guide
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/pt/docs/channels/
---

# Canais

O Jarvix usa um único contrato portável de mensagens em todos os canais. Seu aplicativo envia pedidos e trata webhooks
do mesmo jeito, esteja a pessoa respondendo no WhatsApp, Telegram, Microsoft Teams, Slack ou Discord.

## Canais suportados

| Canal | Forma de conexão |
| --- | --- |
| **WhatsApp (oficial)** | Integração pela API oficial do WhatsApp Business. |
| **WhatsApp (Web)** | Conectado pareando o WhatsApp Web por QR code ou código de pareamento. |
| **Telegram** | Conexão de bot para conversas diretas e grupos. |
| **Microsoft Teams** | Conexão de bot para canais da equipe e conversas diretas. |
| **Slack** | Conexão de app/bot para canais do workspace e DMs. |
| **Discord** | Conexão de bot para canais de servidor e DMs. |

Cada tenant conecta seus próprios números e bots como parte da configuração do tenant. O contrato do Runtime aceita
`WHATSAPP`, `TELEGRAM`, `TEAMS`, `SLACK` e `DISCORD`, mantendo contatos, conversas e memória isolados por tenant.

## Como funcionam o pareamento e as sessões no WhatsApp

- **Pareamento:** Registrar um número de WhatsApp retorna um QR code e um código de pareamento para "Dispositivos
  conectados" no celular. O número escaneado precisa bater com o registrado (incluindo o nono dígito brasileiro).
- **Autenticação durável:** As credenciais da sessão ficam salvas de forma durável, então reinícios reconectam sem
  pedir novo escaneamento.
- **Queda e logout:** Quedas temporárias reconectam automaticamente com backoff enquanto os envios aguardam na fila. Se
  o WhatsApp desconectar a sessão (logout), as credenciais locais são limpas, a fila é preservada sem duplicar envios e
  os trabalhos retomam assim que o número é pareado de novo.
- **Ritmo e aquecimento:** Envios de um mesmo número nunca se sobrepõem e seguem limites diários de aquecimento. Um
  número novo começa com volume menor e cresce na primeira semana, reservando parte da cota para responder quem escreve.
- **Endereços:** Endereços do WhatsApp usam formato E.164 (por exemplo `+5545900000000`). O Jarvix identifica pessoas
  pelos seus próprios IDs ou pelo seu `externalPersonId`, não apenas pelo telefone.
- **Participação em grupos:** Em grupos de WhatsApp, um desejo dito ao grupo para que o assistente faça algo conta como
  pedido e é respondido, enquanto elogios ou conversas sobre o assistente ficam em silêncio e não abrem trabalho.
- **Cópias de mensagens e exclusão:** A conexão do WhatsApp mantém uma cópia das mensagens enviadas e recebidas no
  número separada do armazenamento de conversas do Runtime (atualmente sem prazo automático de expiração). Apagar uma
  pessoa no Runtime não remove as mensagens dela da conexão do WhatsApp, e o agente avisa a pessoa sobre isso antes de
  apagar seus dados.

## Conteúdo portável entre canais

Cada canal traduz as mensagens para o mesmo contrato portável de mensagens:

- Texto, respostas citadas, menções, reações, edições e exclusões.
- Mídia: imagens, vídeos, áudios e notas de voz, arquivos/PDFs, figurinhas e álbuns.
- Interações estruturadas: botões, cartões, links de ação, listas, carrosséis, localização, contatos e enquetes.

Quando um canal não suporta uma combinação específica, o Jarvix retorna erro explícito em vez de descartar campos em
silêncio.

## Passagem para humano em um canal conectado

Se alguém da equipe do tenant escrever manualmente no chat pelo número do tenant—ou se a capability
[Human Handover](./capabilities-catalog.md#human-handover) passar a conversa para a equipe—o Jarvix fica em silêncio
naquela conversa e envia `CONVERSATION_WITH_TEAM`. Quando a equipe terminar, devolva a conversa ao Jarvix com
`POST /v1/tenants/{externalTenantId}/conversations/return` (ou quando a equipe avisar no chat), e o Jarvix emite
`CONVERSATION_BACK`.

## Próximos passos

- Configure horários, grupos e equipe em [Clientes (tenants)](./tenants.md).
- Envie o primeiro pedido em [Pedidos e trabalho](./requests-and-work.md).
