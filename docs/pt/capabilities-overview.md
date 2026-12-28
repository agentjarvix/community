---
id: capabilities-overview
title: Capabilities
description: Entenda o que são Jarvix Capabilities, como se diferenciam de Services e como apps e tenants as ligam e desligam.
kind: guide
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/pt/docs/capabilities-overview/
---

# Capabilities

Uma **capability** é um pacote modular do que o agente sabe fazer: **lidar com pessoas**, **entender o dono e o negócio
dele** e **agir no mundo real**—de fazer follow-up e negociar até responder com informações do negócio, navegar em
sites, fazer ligações, cuidar de e-mail e agenda, realizar compras e pagamentos aprovados e agir sobre sinais do mundo.

Capabilities são diferentes de [Services](./services-overview.md):

| | Capability | Service |
| --- | --- | --- |
| **O que é** | O que o agente sabe fazer: lidar com pessoas, entender o dono e o negócio dele e agir no mundo real | Um assunto de domínio, com dados, regras e testes próprios |
| **Formato** | Agent Plugins (`plugin.json`, `skills/`, ferramentas MCP opcionais) | Aplicação MCP multi-tenant independente para qualquer agente |
| **Ativação** | Ligada e desligada por aplicação, tenant e pedido | Conectada via MCP a qualquer app ou agente |
| **Exemplos** | Follow-up, Negociação, Entrevista, Informações do negócio, Leitura de mídia, Aprendizado, Pesquisa na internet, Navegador, Ligações, E-mail, Agenda, Compras e pagamentos, Sinais do mundo | Cities of World, Providers, Reminders, Finances |

Negociar um preço é uma capability. O catálogo de quem vende o serviço é um Service.

## O que não é uma capability

Conversar com várias pessoas por um mesmo objetivo, participar de grupos (`groupsEnabled`), pedir aprovação
(`approvalEnabled`) e responder a quem escreve fora de um trabalho aberto (`answersStrangers`) fazem parte do núcleo do
Jarvix Runtime. São comportamentos nativos ou configurações do tenant, não capabilities para instalar ou ligar.

## Três tipos de capability

- **Núcleo (`CORE`)** — mantidas pelo time do Jarvix e executadas dentro do processo do Runtime. Veja o
  [Catálogo de capabilities](./capabilities-catalog.md).
- **Aplicação (`APPLICATION`)** — capabilities só de instruções registradas pelo seu app via
  `PUT /v1/capabilities/{name}`. Guardam suas regras de negócio e são visíveis apenas para os tenants da sua aplicação.
- **Comunidade (`COMMUNITY`)** — capabilities no formato Agent Plugins executadas em processos isolados com `access`
  declarado. Para propor ou publicar uma capability da comunidade, abra uma discussão em
  [Ideas](https://github.com/agentjarvix/community/discussions/categories/ideas).

## Ligar e desligar capabilities

A ativação acontece em três níveis, sempre de cima para baixo:

1. **Aplicação** define quais capabilities seus tenants podem usar (e preenche os aliases de modelo exigidos).
2. **Tenant** liga ou desliga cada capability—e ajusta suas configurações—via `PATCH /v1/tenants/{externalTenantId}` no
   campo `capabilities`.
3. **Pedido** pode restringir o conjunto ativo em `capabilities` ou sobrescrever ajustes para aquele trabalho em
   `capabilitySettings`.

Se uma capability declarar `requires`, ligá-la liga automaticamente as capabilities de que ela precisa (por exemplo,
ligar [Notice with Confirmation](./capabilities-catalog.md#notice-with-confirmation) também liga
[Follow-up](./capabilities-catalog.md#follow-up)). Desligar uma capability necessária enquanto outra que depende dela
continua ligada é recusado, e a recusa informa qual capability precisa dela. Ao desligar uma capability, trabalhos já
em andamento terminam usando-a, ou seu app pode encerrar ou cancelar trabalhos abertos via
`POST /v1/tenants/{externalTenantId}/work/settle`.

## Próximos passos

- Conheça todas as capabilities no [Catálogo de capabilities](./capabilities-catalog.md).
- Crie e registre uma capability só de instruções em [Escrever uma capability](./write-a-capability.md).
