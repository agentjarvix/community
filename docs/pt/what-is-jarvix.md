---
id: what-is-jarvix
title: O que é o Jarvix
description: Entenda o Jarvix Runtime, plataformas, tenants, agentes e apps, o que o agente já faz de fábrica e a família Jarvix.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/pt/docs/what-is-jarvix/
---

# O que é o Jarvix

O Jarvix é um runtime de agentes que conversa com pessoas em nome do seu produto ou negócio até resolver um trabalho.
Sua aplicação envia um objetivo, uma conversa única, um fato ou uma mensagem. O agente conduz toda a conversa no
WhatsApp ou nas suas próprias páginas web, espera dias por respostas quando preciso, pede OK antes de assumir
compromissos e entrega o resultado estruturado com evidência no seu webhook.

## Plataformas, tenants, agentes e apps

O Jarvix organiza toda integração em quatro peças:

| Peça | O que é | Exemplos |
| --- | --- | --- |
| **Plataforma** | Um produto que usa o Jarvix Runtime e tem seus próprios clientes. | Um sistema para academias, uma plataforma de saúde, o Jarvix Assistant |
| **Tenant** | Um cliente de uma plataforma. | Uma academia, uma clínica, uma prefeitura |
| **Agente** | Quem conversa com as pessoas para um tenant. | O agente de recepção daquela academia |
| **App** | Um sistema conectado a um tenant, com chaves próprias. | O site ou sistema de agendamento daquela prefeitura |

- Uma plataforma tem muitos tenants, um tenant tem **um ou mais agentes** e um tenant pode conectar quantos apps
  precisar. Cada um pertence apenas ao nível imediatamente acima, e cada plataforma e tenant é estritamente isolado dos
  demais.
- **Compartilhado pelos agentes do mesmo tenant:** o conhecimento do negócio (fontes da Base de Conhecimento e Sites
  registrados), as regras confirmadas, a equipe que ajuda a responder ou aprovar, os apps conectados e o limite de uso
  do tenant.
- **Próprio de cada agente:** nome, tom, número de WhatsApp, horários de contato, capabilities ligadas, pessoas, grupos,
  conversas, trabalhos e memória (além de um limite de uso próprio opcional). Dois agentes do mesmo tenant não veem as
  pessoas nem as conversas um do outro.
- **Escopo por app:** um app conectado atua apenas nos agentes do seu tenant aos quais recebeu acesso.

## Pedido, conversa e resultado

1. **Sua plataforma ou app envia um pedido** para
   `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests` com `kind` igual a `OBJECTIVE`,
   `CONVERSATION`, `FACT` ou `MESSAGE`. O Jarvix devolve `{ work: [...], next: null }` (por exemplo `work[0].workId`
   com `status: "OPEN"`, ou `work: []` para `FACT` e `MESSAGE`).
2. **O agente conduz a conversa**, no privado ou em grupos. Ele fala com várias pessoas em paralelo por um mesmo
   objetivo, faz follow-up, negocia dentro dos limites declarados e emite `APPROVAL_REQUESTED` sempre que precisa de um
   OK.
3. **O Jarvix encerra o trabalho** e entrega `WORK_CLOSED` no seu webhook com `outcome.result` (`RESOLVED`, `FAILED` ou
   `CANCELLED`), `outcome.evidence` e `outcome.data` seguindo o seu `resultSchema`.

Todo trabalho tem apenas dois estados: `OPEN` e `CLOSED`.

## O que o agente já faz

- **Trabalho com vários contatos e memória durável:** Conversa no privado com as pessoas indicadas e com várias ao
  mesmo tempo por um objetivo (até `maximumActiveContacts`, padrão `3`), mantém memória por pessoa (`memoryEnabled`,
  padrão `true`) que se atualiza quando os fatos mudam e apaga sob pedido, e sobrevive a reinícios em esperas de dias.
- **Base de Conhecimento com fonte citada:** Lê sites inteiros registrados—incluindo páginas carregadas por script e os
  PDFs, arquivos Word e planilhas para os quais o site aponta—além de PDFs, fotos, áudios transcritos e notas enviadas
  pelo dono. Toda resposta vem estritamente dos trechos encontrados e cita a fonte, sem nunca inventar fatos. Quando
  `keptDocuments` está ligado no agente, uma pessoa ou grupo também pode pedir no chat para guardar documentos e links
  próprios (até `keptDocumentsLimit`, padrão `50`) e receber respostas com fonte citada depois nas próprias conversas
  (não dentro de um trabalho em andamento).
- **Sites registrados:** Usa sites registrados pelo dono (com login selado opcional e um texto livre dizendo o que
  consultar ou fazer ali) em um navegador isolado por pessoa. Consulta informações, faz perguntas no site e volta depois
  para buscar respostas que demoram, e aguarda um OK explícito antes de enviar qualquer formulário, a menos que o dono
  tenha liberado aquele botão na lista do site. Quando `sitesByConversation` está ligado no agente, a pessoa também pode
  pedir na conversa que ele use um site indicado por ela (sempre aguardando o OK dela antes de enviar qualquer dado).
- **Ajuda da Equipe:** Quando um cliente pergunta algo que o agente não sabe—mesmo sem nenhum app conectado—o agente
  avisa que vai verificar, pergunta à pessoa certa da equipe do tenant (sem dados pessoais de quem perguntou) e leva a
  resposta de volta à conversa.
- **Controles do agente:** Chaves por agente para assumir trabalhos (`workEnabled`), lembrar pessoas (`memoryEnabled`),
  participar de grupos (`groupsEnabled`), exigir aprovações (`approvalEnabled`), falar em nome do negócio ou de quem
  pediu (`speaksFor`) e escolher a quem responder no privado (`answers`: `ANYONE`, `NAMED` ou `REGISTERED`).

## As regras do negócio continuam suas

Quem decide, quem é chamado em seguida, depois de quanto tempo e quais ações exigem OK pertencem à sua plataforma, ao
tenant ou ao app—nunca inventados pelo modelo. Você expressa essas regras como regras confirmadas do tenant, opções do
agente, campos de cada pedido ou uma capability de plataforma feita de instruções. Quando falta uma regra durante um
trabalho de app, o Jarvix pergunta via `QUESTION_ASKED` (e recorre à equipe do tenant se o app responder
`{ "unknown": true }` ou não responder a tempo).

## A família Jarvix

| Componente | Papel | Licença e disponibilidade |
| --- | --- | --- |
| **Jarvix (Jarvix Runtime)** | O runtime de agentes hospedado. | Código fechado. Serviço hospedado (IA incluída, pague pelo uso). |
| **[Jarvix SDK](https://github.com/agentjarvix/jarvix-sdk)** | Contratos, schemas Zod, cliente do Web Channel, verificação de webhooks e utilitários de acesso (`@agentjarvix/sdk`). | Código aberto (Apache-2.0; `npm install @agentjarvix/sdk`), PRs bem-vindos. |
| **[Jarvix Capabilities](https://github.com/agentjarvix/jarvix-capabilities)** | Pacotes modulares com o que o agente sabe fazer: lidar com pessoas, entender o dono e o negócio e agir no mundo real (formato Agent Plugins). | Código aberto (Apache-2.0), PRs bem-vindos. |
| **[Jarvix Services](https://github.com/agentjarvix/jarvix-services)** | Serviços MCP multi-tenant para cidades, prestadores, lembretes, finanças, base de conhecimento e navegador web. | Código aberto (Apache-2.0), PRs bem-vindos. |
| **Jarvix Assistant** | Assistente pessoal no WhatsApp construído sobre o Jarvix Runtime (um tenant e um agente atendendo muitas pessoas). | Produto. |

## Padrões abertos

O Jarvix se apoia em protocolos abertos para que sua stack nunca fique presa a um único framework:

- **REST + Standard Webhooks** para pedidos do backend e entrega assinada de eventos.
- **MCP** (Model Context Protocol) para chamar cada agente como servidor MCP e permitir que o Jarvix chame suas ferramentas MCP ou os Jarvix Services.
- **A2A** (Agent-to-Agent) com Agent Card e delegação de tarefas via JSON-RPC por agente.
- **Chaves de app e OAuth 2.0** — cole a chave de um app conectado direto em servidores e ferramentas, ou troque credenciais por JWTs Bearer curtos de 10 minutos.
- **Agent Plugins** (`plugin.json` + `skills/`) para capabilities.

## Próximos passos

- Siga o [Início rápido](./quickstart.md) para criar um tenant e um agente, enviar um objetivo e validar o webhook.
- Ou vá direto para [Use seu agente de código](./coding-agent-skill.md) para integrar o Jarvix ao seu app com um prompt.
