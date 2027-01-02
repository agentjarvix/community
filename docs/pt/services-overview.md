---
id: services-overview
title: Services
description: Conheça os Jarvix Services—serviços MCP multi-tenant para cidades, prestadores, lembretes, finanças, base de conhecimento e navegador web.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/pt/docs/services-overview/
---

# Services

Os **Jarvix Services** são aplicações **MCP** independentes e multi-tenant donas de assuntos de domínio e motores
compartilhados—com seus próprios dados, regras e testes. Enquanto o Jarvix Runtime cuida de como conversar com pessoas,
os Services cuidam dos assuntos e das fontes com que o agente trabalha.

Os Jarvix Services funcionam com **qualquer** agente ou aplicativo, com ou sem o Jarvix Runtime.

## Como os Services funcionam

- **Sem agente próprio:** Um Service nunca fala diretamente com pessoas. Quando algo acontece—como um lembrete que
  chegou na hora—ele envia um aviso assinado (Standard Webhooks) para o seu app, e o seu app decide se pede ao Jarvix
  Runtime para falar com a pessoa.
- **Acesso OAuth verificado primeiro:** Toda chamada precisa trazer um JWT Bearer OAuth 2.0 válido em
  `Authorization: Bearer`. Os Services validam essa credencial primeiro (respondendo `401` quando ausente ou inválida)
  antes de ler qualquer cabeçalho `x-jarvix-*` (`createAccessVerifier`, `readServiceCaller` e `readPlatformCaller` em
  `@agentjarvix/sdk/access`).
- **Multi-tenant desde o dia 0:** Com o chamador verificado, `x-jarvix-platform`, `x-jarvix-tenant` e `x-jarvix-agent`
  (além de `x-jarvix-person` e `x-jarvix-group` quando aplicável) delimitam a chamada pelos IDs da sua plataforma. Uma
  plataforma ou tenant nunca alcança dados de outro. Veja [MCP](./mcp.md) para verificação da credencial e leitura dos
  cabeçalhos.
- **Revisões MCP (`2026-07-28` e `2025-11-25`):** Os Jarvix Services servem as duas revisões MCP no mesmo endereço; sua
  biblioteca cliente escolhe a revisão sem nenhuma configuração no servidor.
- **Troca de arquivos:** Recibos, PDFs e planilhas trafegam entre o Jarvix Runtime e um Service como recursos de
  arquivo MCP, sem passar pelo modelo de linguagem.

## Services do núcleo

| Service | O que cobre | Estado |
| --- | --- | --- |
| **`cities-of-world`** | Cidades do mundo, limites geográficos e resolução de qual cidade um nome representa (correspondência exata primeiro, até 10 resultados, desambiguação por estado/país). | Service do núcleo |
| **`providers`** | Catálogo de prestadores (empresas do Overture Maps e busca unificada no catálogo, diretórios de locais e web), histórico por pessoa e prestadores recusados. Depende de `cities-of-world`. | Service do núcleo |
| **`reminders`** | Listas, tarefas, lembretes, resumo diário e rotinas periódicas de uma pessoa ou grupo. Avisa o app quando chega a hora. | Service do núcleo |
| **`finances`** | Livros-caixa, entradas e saídas (modelo de partidas dobradas sem expor termos contábeis), saldos calculados, resumos e exportações para reembolso. | Service do núcleo |
| **`knowledge-base`** | Lê sites inteiros registrados (incluindo páginas carregadas por script via `web-browser` e os PDFs, arquivos Word e planilhas para os quais apontam), arquivos enviados pelo dono (PDFs de até 200 páginas e 25 MB, fotos e áudios transcritos) e notas da equipe. Divide documentos pela estrutura em trechos versionados verificados periodicamente para que toda resposta cite a fonte exata. | Service do núcleo |
| **`web-browser`** | Abre páginas renderizadas por script em sessões limpas (alcançando apenas endereços públicos `http`/`https`, com filas separadas para conversas ao vivo e leitura de sites) e executa visitas em navegador isolado por pessoa nos sites registrados. | Service do núcleo |

## Base de Conhecimento e Sites registrados

`knowledge-base` e `web-browser` trabalham juntos para que o agente possa tanto **responder com base no que o negócio já
escreveu** quanto **usar os sistemas que o dono registrou**:

- **Leitura prévia e fonte citada:** Quando o dono registra um site ou envia arquivos, o `knowledge-base` lê cada página
  e arquivo suportado dentro do site com antecedência—abrindo páginas renderizadas por script pelo `web-browser` quando
  a leitura simples vem vazia—e guarda trechos versionados pela estrutura do documento. Na hora da pergunta, o agente
  responde somente com base nos trechos encontrados e cita a fonte exata (sem completar com conhecimento geral; dúvidas
  sem resposta nos documentos entram em uma lista e seguem para o `notFoundPlace` do agente).
- **Declarar as ações de leitura da Base de Conhecimento (`PUT /v1/actions`):** Com o servidor registrado como
  `knowledge-base`, a plataforma precisa declarar `knowledge-base_search`, `knowledge-base_read`,
  `knowledge-base_read_document` e `knowledge-base_list_documents` em `PUT /v1/actions`, cada uma com
  `approval: "FREE"` e `runs: ["CONVERSATION", "WORK"]`. As quatro ferramentas apenas leem; sem essa declaração, cada
  busca exige um OK e não roda na conversa, de modo que o agente nunca responde com base na Base de Conhecimento. Como
  `PUT /v1/actions` substitui a lista inteira da plataforma, envie as quatro junto com as demais ações da plataforma:

  ```json
  {
    "actions": [
      {
        "name": "knowledge-base_search",
        "description": "Searches the customer's documents and sites for what answers the question.",
        "approval": "FREE",
        "runs": ["CONVERSATION", "WORK"]
      },
      {
        "name": "knowledge-base_read",
        "description": "Reads a passage that the search returned, with its source.",
        "approval": "FREE",
        "runs": ["CONVERSATION", "WORK"]
      },
      {
        "name": "knowledge-base_read_document",
        "description": "Reads a whole document of the business, page by page.",
        "approval": "FREE",
        "runs": ["CONVERSATION", "WORK"]
      },
      {
        "name": "knowledge-base_list_documents",
        "description": "Lists the documents of the business that this agent may read.",
        "approval": "FREE",
        "runs": ["CONVERSATION", "WORK"]
      }
    ]
  }
  ```

- **Documentos e links guardados na conversa (`keptDocuments`):** Quando um agente ativa `keptDocuments`, uma pessoa ou
  grupo pode pedir explicitamente no chat para guardar um arquivo (PDF de até 200 páginas, Word, Excel ou foto JPEG/PNG,
  até 25 MB; apenas links quando o agente usa armazenamento próprio) ou um link (até `keptDocumentsLimit`, padrão `50`),
  listar o que foi guardado ou esquecê-lo. O que alguém pede para guardar responde nas conversas, e não dentro de um
  trabalho em andamento. As fontes guardadas ficam estritamente isoladas no `knowledge-base`: itens privados respondem
  apenas àquela pessoa no privado, itens de grupo respondem ao grupo e aos membros atuais no privado, nenhum aparece nas
  fontes do negócio, e esquecer um item ou apagar a pessoa, o grupo ou o agente apaga seus trechos.
- **Uso de um site registrado:** Cada site é registrado uma única vez com endereço, login selado opcional (usuário,
  senha e chave de autenticador, nunca expostos ao modelo), quem pode acionar (`TEAM` ou `EVERYONE`) e até 4.000
  caracteres de orientação em texto livre dizendo o que consultar ou fazer ali. Cada pessoa ganha uma sessão de
  navegador isolada: o agente consulta informações, envia formulários de uma página ou deixa perguntas e volta depois
  para buscar a resposta, trazendo o retorno para a mesma conversa. Todo envio aguarda um OK explícito para aquela
  página, aqueles campos e aquele botão, a menos que o dono tenha liberado aquele botão na lista do site (e ainda exige
  OK se algum campo de texto livre contiver dados pessoais de quem pediu).

## Lembretes, rotinas e próximos passos em grupos

O service `reminders` segue quatro regras pensadas para conversas privadas e em grupo:

- **Grupo ou privado:** O que nasce em um grupo vai para o grupo, e o que é privado fica no privado. Um lembrete de
  grupo sem responsável chega em uma única mensagem no grupo e nunca insiste. Um lembrete com responsável (e o aviso de
  atribuição) também vai para o grupo, citando o responsável; se insistir, as repetições vão no privado apenas para o
  responsável. Quem não está no grupo recebe no privado. Qualquer pessoa pode pedir para mudar o destino (entre grupo
  e privado; sem responsável, apenas quem criou pode pedir no privado). Se o Jarvix não puder escrever no grupo, o
  responsável recebe um aviso privado.
- **Um alerta, uma mensagem:** Todo alerta de lembrete (no privado ou no grupo) sai em uma única mensagem fixa com o
  título e as notas, e a conversa segue normalmente quando a pessoa responde. Quando insiste, o Jarvix escolhe o próximo
  horário entre 15 minutos e 7 dias à frente—inclusive à noite—respeitando o que a pessoa pedir sobre horário.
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

- **Com o Jarvix Runtime:** Conecte o Service como servidor MCP da sua plataforma (e opcionalmente escolha quais
  services cada agente usa em `services`). O Runtime envia o contexto da chamada nos cabeçalhos `x-jarvix-*`. Veja
  [MCP](./mcp.md).
- **Sem o Jarvix Runtime:** Chame o Service diretamente do seu backend ou agente de IA por MCP com token Bearer OAuth e
  os cabeçalhos `x-jarvix-platform`, `x-jarvix-tenant` e `x-jarvix-agent`.

## Próximos passos

- Confira os cabeçalhos `x-jarvix-*` em [MCP](./mcp.md).
- Veja como Services e Capabilities se complementam em [Capabilities](./capabilities-overview.md).
