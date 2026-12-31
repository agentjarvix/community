---
id: services-overview
title: Services
description: Conheça os Jarvix Services—serviços MCP multi-tenant para cidades, prestadores, lembretes e finanças.
kind: guide
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/pt/docs/services-overview/
---

# Services

Os **Jarvix Services** são aplicações **MCP** independentes e multi-tenant donas de assuntos de domínio—com seus
próprios dados, regras e testes. Enquanto o Jarvix Runtime cuida de como conversar com pessoas, os Services cuidam dos
assuntos sobre os quais o agente atua.

Os Jarvix Services funcionam com **qualquer** agente ou aplicativo, com ou sem o Jarvix Runtime.

## Como os Services funcionam

- **Sem agente próprio:** Um Service nunca fala diretamente com pessoas. Quando algo acontece—como um lembrete que
  chegou na hora—ele envia um aviso assinado (Standard Webhooks) para o seu app, e o seu app decide se pede ao Jarvix
  Runtime para falar com a pessoa.
- **Acesso OAuth verificado primeiro:** Toda chamada precisa trazer um JWT Bearer OAuth 2.0 válido em
  `Authorization: Bearer`. Os Services validam essa credencial primeiro (respondendo `401` quando ausente ou inválida)
  antes de ler qualquer cabeçalho `x-jarvix-*` (`createAccessVerifier` e `readServiceCaller` em
  `@agentjarvix/sdk/access`).
- **Multi-tenant desde o dia 0:** Com o chamador verificado, `x-jarvix-tenant` (além de `x-jarvix-person` e
  `x-jarvix-group` quando aplicável) delimita a chamada pelos IDs do seu app. Uma aplicação nunca alcança dados de
  outra. Veja [MCP](./mcp.md) para verificação da credencial e leitura dos cabeçalhos.
- **Revisões MCP (`2026-07-28` e `2025-11-25`):** Os quatro Jarvix Services servem as duas revisões MCP no mesmo
  endereço; sua biblioteca cliente escolhe a revisão sem nenhuma configuração no servidor.
- **Troca de arquivos:** Recibos, PDFs e planilhas trafegam entre o Jarvix Runtime e um Service como recursos de
  arquivo MCP, sem passar pelo modelo de linguagem.

## Services do núcleo

| Service | O que cobre | Estado |
| --- | --- | --- |
| **`cities-of-world`** | Cidades do mundo, limites geográficos e resolução de qual cidade um nome representa (correspondência exata primeiro, até 10 resultados, desambiguação por estado/país). | Service do núcleo |
| **`providers`** | Catálogo de prestadores (empresas Overture e busca unificada em catálogo, Google Places e web), histórico por pessoa e prestadores recusados. Depende de `cities-of-world`. | Service do núcleo |
| **`reminders`** | Listas, tarefas, lembretes, resumo diário e rotinas periódicas de uma pessoa ou grupo. Avisa o app quando chega a hora. | Service do núcleo |
| **`finances`** | Livros-caixa, entradas e saídas (modelo de partidas dobradas sem expor termos contábeis), saldos calculados, resumos e exportações para reembolso. | Service do núcleo |

## Lembretes, rotinas e próximos passos em grupos

O service `reminders` segue quatro regras pensadas para conversas privadas e em grupo:

- **Grupo ou privado:** O que nasce em um grupo vai para o grupo, e o que é privado fica no privado. Um lembrete de
  grupo sem responsável chega em uma única mensagem no grupo e nunca insiste. Um lembrete com responsável (e o aviso de
  atribuição) também vai para o grupo, citando o responsável; se insistir, as repetições vão no privado apenas para o
  responsável. Quem não está no grupo recebe no privado. Qualquer pessoa pode pedir para mudar o destino (entre grupo
  e privado; sem responsável, apenas quem criou pode pedir no privado). Se o Jarvix não puder escrever no grupo, o
  responsável—ou quem criou, quando não há responsável—recebe um aviso privado.
- **Um alerta, uma mensagem:** Todo alerta de lembrete (no privado ou no grupo) sai em uma única mensagem fixa com o
  título e as notas—nenhum modelo a reescreve, e a conversa segue normalmente quando a pessoa responde. Quando insiste,
  o Jarvix escolhe o próximo horário entre 15 minutos e 7 dias à frente (respeitando o que a pessoa pedir sobre horário
  e adiando insistências noturnas para a manhã seguinte).
- **Rotinas:** Rotinas agendadas pertencem ao service `reminders` (separadas do resumo diário). No horário definido, o
  Jarvix executa um trabalho por conta própria e envia o resultado onde a rotina foi pedida—no grupo ou no privado,
  podendo mudar de lugar a pedido. Ela conta apenas o que mudou, ou envia uma linha curta quando não há novidade. Pela
  conversa, as pessoas podem ver, pausar, retomar, executar agora ou apagar uma rotina (rotinas pessoais pertencem
  apenas àquela pessoa; qualquer membro controla a de um grupo). O limite padrão é de 10 rotinas ativas por pessoa e 10
  por grupo. Uma falha é avisada uma vez enquanto a próxima execução segue; três falhas seguidas pausam a rotina, e
  duas execuções da mesma rotina nunca rodam ao mesmo tempo.
- **Próximos passos em grupos:** Quando pessoas em um grupo combinam tarefas sem chamar o Jarvix diretamente, o Jarvix
  espera a conversa acalmar, envia uma única mensagem no grupo com quem faz o quê e pergunta se deve anotar—salvando
  apenas após um sim e sem avisar ninguém no privado. Itens simples do dia a dia (como algo que acabou ou concluir uma
  tarefa já anotada) continuam automáticos, sem perguntar.

## Usar um Service com ou sem o Jarvix Runtime

- **Com o Jarvix Runtime:** Conecte o Service como servidor MCP da sua aplicação (ou de tenants selecionados). O
  Runtime envia o contexto da chamada nos cabeçalhos `x-jarvix-*`. Veja [MCP](./mcp.md).
- **Sem o Jarvix Runtime:** Chame o Service diretamente do seu backend ou agente de IA por MCP com token Bearer OAuth e
  o cabeçalho `x-jarvix-tenant`.

## Próximos passos

- Confira os cabeçalhos `x-jarvix-*` em [MCP](./mcp.md).
- Veja como Services e Capabilities se complementam em [Capabilities](./capabilities-overview.md).
