---
id: capabilities-overview
title: Capabilities
description: Entenda o que são as Jarvix Capabilities, como diferem de Services e como plataformas, agentes e pedidos as controlam.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/pt/docs/capabilities-overview/
---

# Capabilities

Uma **capability** é um pacote modular do que o agente sabe fazer: **lidar com pessoas**, **entender o dono e o negócio
dele** e **agir no mundo real**—desde fazer follow-up e negociar até responder com informações do negócio, usar sites
registrados, fazer ligações, cuidar de e-mail e agenda, realizar compras e pagamentos aprovados e reagir a sinais
externos.

Capabilities são diferentes de [Services](./services-overview.md):

| | Capability | Service |
| --- | --- | --- |
| **Papel** | O que o agente sabe fazer: lidar com pessoas, entender o dono e o negócio e agir no mundo real | Um assunto de domínio ou motor compartilhado, com seus próprios dados, regras e testes |
| **Formato** | Agent Plugins (`plugin.json`, `skills/`, ferramentas MCP opcionais) | Aplicação MCP multi-tenant independente para qualquer agente |
| **Ativação** | Ligada e desligada por plataforma, agente e pedido | Conectado via MCP à plataforma, a agentes escolhidos ou a outra stack |
| **Exemplos** | Follow-up, Negotiation, Interview, Informações do negócio, Media Reading, Aprendizado, Web Search, Navegador, Ligações, E-mail, Agenda, Compras e pagamentos, Sinais do mundo | Cities of World, Providers, Reminders, Finances, Knowledge Base, Web Browser |

Negociar um preço é uma capability. O catálogo de empresas que prestam o serviço—ou a Base de Conhecimento que indexa e
busca os documentos do cliente—é um Service.

## O que não é uma capability

Conversar com várias pessoas por um mesmo objetivo (`maximumActiveContacts`), perguntar à equipe do tenant quando o
agente não sabe algo (**Ajuda da Equipe**), participar de grupos (`groupsEnabled`), exigir aprovações
(`approvalEnabled`), ligar ou desligar trabalhos (`workEnabled`) e memória (`memoryEnabled`) e escolher a quem responder
(`answers`) já vêm embutidos no Jarvix Runtime. São configurações do agente ou comportamentos nativos, não capabilities
para instalar.

## Três tipos de capabilities

- **Core (`CORE`)** — construídas e mantidas pelo time do Jarvix, rodando dentro do processo do Runtime. Veja o
  [Catálogo de capabilities](./capabilities-catalog.md).
- **Plataforma (`PLATFORM`)** — capabilities apenas de instruções registradas pela sua plataforma em
  `PUT /v1/capabilities/{name}`. Guardam as instruções do seu produto e ficam visíveis somente para os tenants e agentes
  da sua plataforma.
- **Comunidade (`COMMUNITY`)** — capabilities no formato Agent Plugins que rodam em processos isolados com `access`
  declarado. Para propor ou publicar uma capability comunitária, abra uma discussão em
  [Ideas](https://github.com/agentjarvix/community/discussions/categories/ideas).

## Como ligar e desligar capabilities

A ativação funciona de cima para baixo em três níveis:

1. **Plataforma** define quais capabilities instaladas seus agentes podem usar (`PUT /v1/capabilities/{name}/allowed` e
   `DELETE /v1/capabilities/{name}/allowed`) e preenche eventuais apelidos de modelos.
2. **Agente** liga ou desliga cada capability—e ajusta suas configurações ou define uma `rule`—via
   `PATCH /v1/tenants/{externalTenantId}/agents/{externalAgentId}` em `capabilities` (consultável em
   `GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/capabilities`).
3. **Pedido** pode restringir o conjunto ativo em `capabilities` ou sobrescrever parâmetros daquele trabalho em
   `capabilitySettings`.

Se uma capability declara `requires`, ligá-la ativa automaticamente as capabilities de que ela depende (por exemplo,
ligar [Notice with Confirmation](./capabilities-catalog.md#notice-with-confirmation) ativa também
[Follow-up](./capabilities-catalog.md#follow-up)). Desligar uma capability exigida enquanto a dependente continua ativa
é recusado, e a resposta indica qual capability precisa dela. Desligar uma capability deixa o trabalho já em andamento
terminar com ela, ou o app pode decidir o destino do trabalho aberto em
`POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/settle`.

## Próximos passos

- Explore todas as capabilities no [Catálogo de capabilities](./capabilities-catalog.md).
- Crie e registre uma capability em [Escrever uma capability](./write-a-capability.md).
