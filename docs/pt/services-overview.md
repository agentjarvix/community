---
id: services-overview
title: Services
description: Conheça os Jarvix Services—serviços MCP abertos e multi-tenant para cidades, prestadores, lembretes e finanças.
kind: guide
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/pt/docs/services-overview/
---

# Services

Os **Jarvix Services** são aplicações **MCP** independentes e multi-tenant donas de assuntos de domínio—com seus
próprios dados, regras e testes. Enquanto o Jarvix Runtime cuida de como conversar com pessoas, os Services cuidam dos
assuntos sobre os quais o agente atua.

Os Services têm código aberto (Apache-2.0 em `jarvix-services`) e funcionam com **qualquer** agente ou aplicativo, com
ou sem o Jarvix Runtime.

## Como os Services funcionam

- **Sem agente próprio:** Um Service nunca fala diretamente com pessoas. Quando algo acontece—como um lembrete que
  chegou na hora—ele envia um aviso assinado (Standard Webhooks) para o seu app, e o seu app decide se pede ao Jarvix
  Runtime para falar com a pessoa.
- **Multi-tenant desde o dia 0:** Toda chamada leva a aplicação verificada e `x-jarvix-tenant` (além de
  `x-jarvix-person` e `x-jarvix-group` quando aplicável), usando os IDs do seu app. Uma aplicação nunca alcança dados
  de outra.
- **Acesso OAuth:** Os Services validam os mesmos tokens OAuth Bearer JWT de curta duração que o Jarvix Runtime.
- **Troca de arquivos:** Recibos, PDFs e planilhas trafegam entre o Jarvix Runtime e um Service como recursos de
  arquivo MCP, sem passar pelo modelo de linguagem.

## Services em `jarvix-services`

| Service | O que cobre | Estado |
| --- | --- | --- |
| **`cities-of-world`** | Cidades do mundo, limites geográficos e resolução de qual cidade um nome representa (correspondência exata primeiro, até 10 resultados, desambiguação por estado/país). | Service do núcleo |
| **`providers`** | Catálogo de prestadores (empresas Overture e busca unificada em catálogo, Google Places e web), histórico por pessoa e prestadores recusados. Depende de `cities-of-world`. | Service do núcleo |
| **`reminders`** | Listas, tarefas, lembretes, resumo diário e rotinas periódicas de uma pessoa ou grupo. Avisa o app quando chega a hora. | Service do núcleo |
| **`finances`** | Livros-caixa, entradas e saídas (modelo de partidas dobradas sem expor termos contábeis), saldos calculados, resumos e exportações para reembolso. | Service do núcleo |

## Usar um Service com ou sem o Jarvix Runtime

- **Com o Jarvix Runtime:** Conecte o Service como servidor MCP da sua aplicação (ou de tenants selecionados). O
  Runtime envia o contexto da chamada nos cabeçalhos `x-jarvix-*`. Veja [MCP](./mcp.md).
- **Sem o Jarvix Runtime:** Chame o Service diretamente do seu backend ou agente de IA por MCP com token Bearer OAuth e
  o cabeçalho `x-jarvix-tenant`.

## Próximos passos

- Confira os cabeçalhos `x-jarvix-*` em [MCP](./mcp.md).
- Veja como Services e Capabilities se complementam em [Capabilities](./capabilities-overview.md).
