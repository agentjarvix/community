---
id: tenants
title: Tenants, agentes e apps
description: Modele plataformas, tenants, agentes e apps conectados, e configure Base de Conhecimento, Sites, Ajuda da Equipe e exclusão de dados.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/pt/docs/tenants/
---

# Tenants, agentes e apps

O Jarvix separa **quem é o cliente do negócio**, **quem conversa com as pessoas** e **quais sistemas chamam a API**:

- **Plataforma:** um produto que usa o Jarvix Runtime e tem seus próprios clientes.
- **Tenant:** um cliente de uma plataforma—por exemplo, uma academia, clínica ou prefeitura—identificado pelo seu
  `externalTenantId`.
- **Agente:** quem conversa com as pessoas para um tenant, identificado por `externalAgentId`. Um tenant tem **um ou
  mais agentes**. Cada agente mantém nome, tom, número de WhatsApp, horários de contato, capabilities, pessoas, grupos,
  conversas, trabalhos e memória próprios; dois agentes do mesmo tenant nunca veem as pessoas nem as conversas um do
  outro.
- **App:** um sistema conectado a um tenant, com chaves próprias e webhook opcional. Um app alcança apenas os agentes do
  seu tenant aos quais recebeu permissão explícita (`grants`).

Os agentes de um mesmo tenant compartilham o que pertence ao negócio como um todo: fontes da **Base de Conhecimento**,
**Sites** registrados, **regras** confirmadas, a **equipe**, os **apps** conectados e o **limite de uso** do tenant
(`spendingLimitUsd`). Criar um novo tenant ou agente não exige nenhuma alteração manual no provedor OAuth.

## Criar e atualizar um tenant

Apenas uma plataforma registrada pelo Jarvix gerencia tenants pela API (`POST /v1/tenants`, `GET /v1/tenants`,
`GET /v1/tenants/{externalTenantId}` e `PATCH /v1/tenants/{externalTenantId}`); clientes do Console criam a conta, o
agente, a conexão do WhatsApp e as chaves de app em [console.agentjarvix.com](https://console.agentjarvix.com):

```bash
curl -X POST "$JARVIX_URL/v1/tenants" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalTenantId": "northside-fitness",
    "name": "Northside Fitness",
    "owners": [
      {
        "externalPersonId": "owner-dana",
        "name": "Dana Reed",
        "addresses": [{ "channel": "WHATSAPP", "address": "+5511999990199" }]
      }
    ],
    "spendingLimitUsd": 250
  }'
```

Retorna `201 Created` com o objeto `Tenant` (`externalTenantId`, `name`, `owners` com seus `addresses` e `confirmedAt`,
`spendingLimitUsd`, `spendingLimitPeriod`, `spentUsd`, `spentThisMonthUsd` e `createdAt`), ou `409 Conflict`
(`tenant_exists`) se esse `externalTenantId` já existir na sua plataforma. `spendingLimitPeriod` define o que
`spendingLimitUsd` soma entre todos os agentes do tenant (custo de modelos e máquinas em USD): `"TOTAL"` (tudo desde o
primeiro dia, padrão quando omitido) ou `"MONTH"` (o mês UTC atual, retomando automaticamente quando o mês seguinte
começa). Quando o uso correspondente atinge `spendingLimitUsd`, nenhuma nova conversa ou trabalho começa (`409
spending_limit_reached`), enquanto o trabalho já em andamento termina.

## Criar, ativar e atualizar um agente

Criar um agente pela API (`POST $JARVIX_URL/v1/tenants/{externalTenantId}/agents`) também é exclusivo de uma plataforma
registrada (uma chave de app criada em `console.agentjarvix.com` atualiza um agente já existente com `PATCH` em
`https://api.agentjarvix.com` quando recebe `changesAgent: true`):

```bash
curl -X POST "$JARVIX_URL/v1/tenants/northside-fitness/agents" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalTenantId": "northside-fitness",
    "externalAgentId": "front-desk",
    "name": "Recepção Northside",
    "timeZone": "America/Sao_Paulo",
    "locale": "pt-BR",
    "answers": "ANYONE",
    "contactHours": [
      { "weekdays": [1, 2, 3, 4, 5], "start": "08:00", "end": "20:00" },
      { "weekdays": [6], "start": "08:00", "end": "12:00" }
    ],
    "capabilities": {
      "negotiation": { "enabled": true }
    }
  }'
```

Todo novo agente nasce com `status: "SETUP"` e não responde a ninguém até sair da configuração inicial. Com
`contactHours`, `timeZone` e `locale` preenchidos, envie `PATCH /v1/tenants/{externalTenantId}/agents/{externalAgentId}`
com `leaveSetup: true` (passando `status` para `"ACTIVE"`, ou `409 setup_incomplete` listando o que falta) e
`open: true` quando estiver pronto para atender fora da equipe e dos trabalhos já abertos:

- `GET /v1/tenants/{externalTenantId}/agents` — lista paginada dos agentes do tenant.
- `POST /v1/tenants/{externalTenantId}/agents/summaries` — leitura em lote de até 50 agentes com `workInProgress`,
  `activeToday` e `hasConversations` (apenas credencial da plataforma).
- `GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}` — configuração completa do agente e uso (`spentUsd` e
  `spentThisMonthUsd`).
- `PATCH /v1/tenants/{externalTenantId}/agents/{externalAgentId}` — atualização parcial (`null` restaura o padrão de um
  campo opcional; `personality` muda campo a campo; em `capabilities`, cada chave enviada substitui toda a entrada
  daquela capability).

## Configurações do agente

| Campo | Obrigatório | Padrão | Descrição |
| --- | --- | --- | --- |
| `externalTenantId` | Sim | — | Identificador do tenant (deve coincidir com o caminho da URL). |
| `externalAgentId` | Sim | — | Identificador estável deste agente dentro do tenant. |
| `name` | Sim | — | Nome de exibição do agente. |
| `status` / `leaveSetup` | Só em `PATCH` | `SETUP` | Nasce em `SETUP`. Envie `leaveSetup: true` com `contactHours`, `timeZone` e `locale` definidos para passar a `ACTIVE`; depois `status` alterna entre `ACTIVE` e `INACTIVE`. |
| `open` | Não | `false` | Enquanto `false`, o agente responde apenas à equipe e a participantes de trabalhos abertos, e não entra em grupos. |
| `timeZone` | Antes de `leaveSetup` | `null` | Fuso IANA (por exemplo `America/Sao_Paulo`). |
| `locale` | Antes de `leaveSetup` | `null` | Idioma BCP 47 (por exemplo `pt-BR`). |
| `contactHours` | Antes de `leaveSetup` | `null` | Janelas em que o agente pode iniciar contato (`weekdays` 1=Seg a 7=Dom, `start` e `end` `HH:MM`). |
| `teamHours` | Não | `null` | Janelas em que a equipe humana atende e o agente se afasta (concluindo as conversas já iniciadas). |
| `personality` | Não | `{}` | Campos opcionais `name`, `tone`, `personality`, `disclosesVirtualAssistant`, `otherSubjects`, `does` e `doesNot`. |
| `answers` | Não | `NAMED` | A quem o agente responde no privado: `ANYONE`, `NAMED` (equipe, `agentDataPeople` ou `answeredPeople`) ou `REGISTERED` (também pessoas marcadas com `registered: true` por um app). Participantes de trabalhos abertos sempre recebem resposta. (`answersStrangers` é o equivalente booleano: `true` = `ANYONE`, `false` = `NAMED`.) |
| `answeredPeople` | Não | `[]` | Pessoas atendidas no privado quando `answers` é `NAMED` ou `REGISTERED`, cada uma como `{ externalPersonId }`, `{ personId }` ou `{ channel, address }`. Elas são atendidas em todos os canais em que o agente as reconhece. Enviar a lista substitui a anterior, e quem sai dela sem nunca ter escrito para o agente é apagado. |
| `speaksFor` | Não | `BUSINESS` | Em nome de quem o agente escreve a terceiros quando pedido no chat: `BUSINESS` (protege telefone e sobrenome de quem pediu) ou `REQUESTER`. |
| `workEnabled` | Não | `true` | Quando `false`, trabalhos abertos terminam, novos pedidos de trabalho retornam `409 work_disabled` e pedidos `MESSAGE` continuam saindo. |
| `memoryEnabled` | Não | `true` | Quando `false`, o agente não consulta nem grava memória por pessoa (o que já sabia fica guardado para quando voltar a `true`). |
| `personalAccountsEnabled` | Não | `false` | Permite que uma pessoa conecte seu próprio número de WhatsApp pedindo ao agente no privado. |
| `keptDocuments` | Não | `false` | Permite que uma pessoa ou grupo peça na conversa para o agente guardar documentos (PDFs de até 200 páginas, Word, Excel e fotos JPEG/PNG, até 25 MB) e links, listá-los ou esquecê-los e responder com fonte citada depois nas conversas (não dentro de um trabalho em andamento). Agentes com armazenamento próprio de arquivos guardam apenas links. Enquanto `false`, o agente não guarda nada nem lista ou esquece o que guardou. Definir `true` exige o `knowledge-base` registrado para todos os agentes da plataforma (`409 knowledge_base_not_registered`), com `knowledge-base_search`, `knowledge-base_read`, `knowledge-base_read_document` e `knowledge-base_list_documents` declaradas como `FREE` para `CONVERSATION` e `WORK` em `PUT /v1/actions` (junto com as demais ações da plataforma). |
| `keptDocumentsLimit` | Não | `50` | Máximo de documentos e links (`1`–`10000`) que cada pessoa ou grupo pode manter guardados com o agente por vez. Reduzir o valor não apaga o que já foi guardado; quem estiver acima mantém o que tem e não guarda novos itens. |
| `sitesByConversation` | Não | `false` | Permite que uma pessoa peça na conversa para o agente usar um site indicado por ela, informando o login por um link único no chat privado quando necessário (apenas ela usa esse site, e todo envio lá aguarda o OK dela). |
| `retentionDays` | Não | `null` | Dias de retenção de conversas e memória; `null` mantém até pedido de exclusão. |
| `maximumActiveContacts` | Não | `3` | Máximo de pessoas com quem o agente fala em paralelo em um mesmo trabalho. |
| `appAnswerMinutes` | Não | `30` | Minutos que o Jarvix espera o app responder `QUESTION_ASKED` antes de perguntar à equipe do tenant. |
| `approvalEnabled` | Não | `true` | Quando `false`, ações que exigem OK ficam aguardando e nunca executam sem aprovação. |
| `approvalRequirements` | Não | `[]` | Ações que sempre exigem OK neste agente, com seu `approver`. |
| `groupsEnabled` | Não | `false` | Habilita participação em grupos de canal. |
| `groupSpeaksBySelf` | Não | `["WORK_IN_PROGRESS"]` | Quando fala em grupos sem ser chamado (`WORK_IN_PROGRESS`, `CAN_HELP`). |
| `groupWorkDecidedBy` | Não | `REQUESTER` | Quem decide em trabalhos abertos em grupo (`REQUESTER` ou `ANY_MEMBER`). |
| `memoryExcludedSubjects` | Não | `[]` | Assuntos em linguagem simples que nunca entram na memória (por exemplo `"dados clínicos"`). |
| `agentDataPeople` | Não | `[]` | Pessoas autorizadas a consultar dados gerais do agente no privado (`x-jarvix-agent-access: true`). |
| `notFoundPlace` | Não | `null` | Para onde encaminhar quando a Base de Conhecimento não tem a resposta: `{ kind: "TEAM" }`, `{ kind: "PHONE", number }` ou `{ kind: "LINK", url }`. |
| `spendingLimitUsd` | Não | `null` | Limite opcional em dólares (modelos e máquinas) deste agente dentro do `spendingLimitUsd` do tenant. |
| `spendingLimitPeriod` | Não | `TOTAL` | O que `spendingLimitUsd` conta: `TOTAL` (desde o primeiro dia, padrão quando omitido) ou `MONTH` (mês UTC atual, retomando no mês seguinte). |
| `webDailyMessageLimit` | Não | `null` | Limite opcional de mensagens por pessoa em 24 horas no Web Channel (`429 daily_limit` com `resetsAt`). |
| `capabilities` | Não | `{}` | Mapa de capability para `{ enabled, settings?, rule? }`. |
| `services` | Não | `null` | Lista de services da plataforma usados por este agente; `null` usa todos os oferecidos pela plataforma. |

## Apps conectados e chaves

A plataforma conecta apps a um tenant em `/v1/tenants/{externalTenantId}/apps` e concede acesso a agentes específicos em
`PUT /v1/tenants/{externalTenantId}/apps/{appId}/grants/{externalAgentId}`:

- **Permissões (`grants`):** `{ receivesUnrequested, changesAgent }`. Todo app com permissão em um agente pode enviar
  pedidos, ler seus trabalhos, responder perguntas e chamar MCP ou A2A daquele agente. `receivesUnrequested: true`
  também entrega trabalhos e perguntas iniciados no chat sem pedido daquele app; `changesAgent: true` permite gerenciar
  pessoas, grupos, conversas, número, acessos do Web Channel e opções do agente (sem ela, essas rotas respondem
  `403 agent_change_forbidden`).
- **Chaves:** `POST .../apps` e `POST .../apps/{appId}/keys` devolvem `{ key, clientId, clientSecret, app }` uma única
  vez (o Jarvix nunca armazena a chave em aberto). Cole `key` direto em `Authorization: Bearer $JARVIX_TOKEN` em
  servidores e ferramentas, ou troque `clientId` e `clientSecret` via OAuth 2.0. Troque chaves sem indisponibilidade com
  `POST .../keys/{keyId}/replace` (`daysTogether`: `1`, `7` ou `30`) ou revogue imediatamente com
  `POST .../keys/{keyId}/revoke`.

## O que os agentes do tenant sabem e usam

- **Base de Conhecimento, regras e estudo (`/sources`, `/rules`, `/study`):** O dono informa endereços de sites, envia
  arquivos (PDFs de até 200 páginas e 25 MB, fotos e áudios transcritos de até 5 minutos) e registra notas da equipe. O
  service `knowledge-base` lê o site inteiro com antecedência—incluindo páginas renderizadas por script e os PDFs,
  arquivos Word e planilhas para os quais o site aponta—e mantém trechos versionados verificados periodicamente. Toda
  resposta sai apenas dos trechos encontrados e cita a fonte; quando os documentos não respondem ou divergem, o agente
  informa isso e encaminha para `notFoundPlace`. Regras confirmadas (`/rules` ou declarações confirmadas em `/study`)
  acompanham o agente em todos os turnos sem depender de busca. Para que o agente responda pela Base de Conhecimento, a
  plataforma também precisa declarar as quatro ações de leitura `knowledge-base_*` como `FREE` em `PUT /v1/actions`
  (veja [Services](./services-overview.md)). Além disso, quando `keptDocuments` é `true` em um agente (exigindo o
  `knowledge-base` registrado para todos os agentes da plataforma, ou `409 knowledge_base_not_registered`), uma pessoa
  ou grupo pode pedir na conversa para guardar até `keptDocumentsLimit` documentos e links próprios (apenas links quando
  o agente usa armazenamento de arquivos próprio), respondendo nas conversas e não dentro de um trabalho em andamento: o
  que uma pessoa guarda no privado responde apenas a ela no privado e nunca aparece em `/sources`, o que é guardado em
  um grupo responde naquele grupo e no privado dos membros atuais, e esquecer um item—ou apagar a pessoa, o grupo ou o
  agente—apaga também seus trechos.
- **Sites (`/sites`):** Registre um site uma única vez com `address`, `signIn` selado opcional (`user`, `password` e
  `authenticatorKey` opcional, nunca vistos pelo modelo nem devolvidos pela API), público (`usedBy`: `TEAM` ou
  `EVERYONE`) e `guidance` em texto livre (até 4.000 caracteres) dizendo o que aprender, consultar ou fazer lá. Cada
  pessoa usa uma sessão de navegador isolada: o agente consulta informações, deixa perguntas ou preenche formulários de
  uma página, volta para conferir quando a resposta demora horas ou dias e traz o retorno para a mesma conversa. Antes
  de enviar qualquer coisa no site, aguarda um OK explícito para aquela página, aqueles campos e aquele botão—a menos que
  o dono tenha liberado essa ação (`allowAlways: true` em `POST .../sites/{siteId}/approvals/{approvalId}`, listada em
  `freeActions`). Mesmo em uma ação liberada, se um campo de texto livre contiver dados pessoais de quem pediu, o envio
  ainda aguarda OK. Páginas lidas atrás de login aguardam confirmação em `waiting-pages`, salvo orientação expressa no
  `guidance`. Além disso, quando `sitesByConversation` é `true` em um agente, uma pessoa também pode pedir na conversa
  para o agente usar um site indicado por ela (informando o login por um link único enviado no privado; apenas ela usa
  esse site, e tudo o que é enviado lá aguarda o OK dela).
- **Ajuda da Equipe (`/team`, `/team-settings`, `/team-questions`):** Cadastre a equipe no tenant (`mayAnswer`,
  `mayApprove`, `mayTake` e um `subject` opcional como `"preços e pagamentos"`). Cada agente se apresenta dentro do seu
  `contactHours` e não envia dúvidas de clientes antes da confirmação (`CONFIRMED`). Quando o agente não sabe responder
  algo que um cliente perguntou—mesmo sem app conectado—ele avisa que vai checar, remove nome, telefone e detalhes
  pessoais da pergunta, consulta a pessoa certa da equipe (`SUBJECT_THEN_ORDER` ou `ORDER`, recorrendo ao WhatsApp de um
  dono confirmado se ninguém da lista puder responder) e traz a resposta de volta à conversa. As perguntas em aberto
  também podem ser listadas e respondidas em
  `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team-questions`.

## Desativar um agente e apagar dados

- **Desativar um agente (`status: "INACTIVE"`), desligar `workEnabled` ou desativar uma capability:** Nada novo começa,
  enquanto os trabalhos em andamento terminam. Liste trabalhos abertos com
  `GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/work` e conclua ou cancele explicitamente com
  `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/settle`.
- **Apagar uma pessoa:** `DELETE /v1/tenants/{externalTenantId}/agents/{externalAgentId}/people` apaga tudo sobre a
  pessoa em um agente (ou `DELETE /v1/tenants/{externalTenantId}/people` em todos os agentes do tenant que conheçam esse
  `externalPersonId`), cancelando antes o trabalho aberto dela e emitindo `PERSON_ERASED`. Quando alguém pede exclusão
  no WhatsApp, o agente avisa que a conexão do WhatsApp mantém cópia própria das mensagens separada da exclusão por
  pessoa no Runtime.

## Próximos passos

- Envie trabalho para um agente em [Pedidos e trabalho](./requests-and-work.md).
- Consulte todas as rotas de tenants, apps, agentes, sites, conhecimento e equipe na [Referência da API](./api-reference.md).
