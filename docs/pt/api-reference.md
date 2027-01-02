---
id: api-reference
title: Referência da API
description: Referência completa de rotas HTTP, Web Channel, MCP e A2A do Jarvix Runtime e do pacote @agentjarvix/sdk 0.7.0.
kind: reference
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/pt/docs/api-reference/
---

# Referência da API

Qual endereço usar:

- **Com a chave de um app, ou a partir de uma página com o Web Channel:** `https://api.agentjarvix.com`. A chave de um
  app alcança as rotas sob `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/`. Uma página alcança `/web/v1/` com
  o acesso de uma pessoa.
- **Como plataforma:** o endereço que você recebe de nós. Todas as demais rotas `/v1/` funcionam apenas lá.
- `$JARVIX_URL` nos exemplos é o endereço que vale para o seu caso.

Todas as rotas `/v1/*` autenticam com `Authorization: Bearer $JARVIX_TOKEN` e corpos JSON
(`Content-Type: application/json`, até **1 MiB** por chamada JSON; corpos maiores retornam `413 request_too_large`, e
arquivos são enviados separadamente).

- **Credenciais da plataforma** (JWTs Bearer OAuth 2.0 curtos de **10 minutos**) podem chamar qualquer rota `/v1/*` dos
  tenants, apps conectados e agentes daquela plataforma.
- **Chaves de apps conectados** (coladas diretamente como `Bearer $JARVIX_TOKEN` em servidores e ferramentas, nunca no
  navegador, ou trocadas via OAuth 2.0; uma chave revogada para na hora) alcançam apenas
  `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/...` nos agentes presentes em `grants`. Todo app autorizado
  pode chamar `requests`, `work`, `questions`, `files`, `events`, `mcp` e `a2a` daquele agente; as demais rotas do
  agente exigem `changesAgent: true` na permissão (`403 agent_change_forbidden`), e rotas do tenant ou da plataforma
  retornam `403 only_platform`.
- **Rotas do Web Channel** (`/web/v1/*`) autenticam com o `token` de 10 minutos por pessoa emitido em
  `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/web/accesses`.

## Respostas de erro

Verifique sempre o **código de erro**, nunca o texto da mensagem:

- Nas respostas HTTP (e recusas de ferramentas MCP com `isError: true`), leia o campo JSON `error` (por exemplo
  `"invalid_request"`), nunca os textos em `message`.
- Nos erros de protocolo MCP, leia o código numérico JSON-RPC (`-32602` para ferramenta desconhecida, `-32603` para
  falha interna). Para um agente desconhecido, o endpoint MCP responde HTTP `404` com `{"error":"unknown_agent"}` tanto
  em `2026-07-28` quanto em `2025-11-25` (o cliente oficial fixado em `2026-07-28` exibe `"Version negotiation failed"`
  no texto—verifique sempre o código).

| Status | Formato do corpo | Significado |
| --- | --- | --- |
| `400` | `{ "error": "invalid_request", "fields": [{ "field", "message" }] }` (ou `path_mismatch`, `number_invalid`, `invalid_phone`, `order_mismatch`, `type_not_accepted`, `too_large`, `too_long`, `length_unknown`, `not_heard`) | Falha de validação de schema, divergência com a URL ou formato inválido de arquivo/entrada. |
| `401` | `{ "error": "unauthorized" }` | Credencial Bearer ausente, inválida, revogada ou expirada. |
| `403` | `{ "error": "only_platform" }`, `{ "error": "agent_change_forbidden" }` ou `{ "error": "another_platform" }` | App conectado chamou rota de plataforma/tenant, agente sem permissão ou rota de gestão do agente sem `changesAgent: true`, ou `x-jarvix-platform` indicou outra plataforma. |
| `404` | `{ "error": "unknown_agent" }` (ou `unknown_tenant`, `unknown_app`, `unknown_key`, `unknown_webhook_secret`, `unknown_member`, `unknown_site`, `unknown_free_action`, `unknown_source`, `unknown_rule`, `unknown_study`, `unknown_statement`, `unknown_request`, `unknown_work`, `unknown_person`, `unknown_group`, `unknown_question`, `unknown_approval`, `unknown_capability`) | Recurso inexistente (ou pertencente a outra plataforma, tenant ou agente sem permissão). |
| `409` | `{ "error": "tenant_exists" }` (ou `agent_exists`, `app_exists`, `site_exists`, `source_exists`, `agent_in_setup`, `setup_incomplete`, `agent_inactive`, `agent_turned_off`, `work_disabled`, `spending_limit_reached`, `knowledge_base_not_registered`, `rules_full`, `reading_off`, `request_conflict`, `already_answered`, `superseded`, `no_sign_in`, `no_webhook_url`, `still_ending`, `phone_taken`, `own_number`, `number_in_use`, `number_is_contact`, `number_managed_by_operator`, `capability_installed`, `capability_in_use`, `missing_model`, `group_not_on_agent_number`, `address_already_theirs`, `address_of_agent`, `address_not_registered`) | Conflito com o estado atual do recurso ou regra de domínio. |
| `413` | `{ "error": "request_too_large" }` | Corpo JSON maior que 1 MiB. |
| `422` | `{ "error": "address_invalid" }` (ou `address_not_public`, `same_number`, `unknown_grant_agent`, `unknown_site_agent`) | Endereço inválido/não público ou referência a agente fora do tenant. |
| `503` | `{ "error": "access_check_unavailable" }`, `{ "error": "key_provider_unavailable" }`, `{ "error": "whatsapp_unavailable" }`, `{ "error": "knowledge_base_unavailable" }`, `{ "error": "channel_unavailable" }` ou `{ "error": "conversation_busy" }` (com `Retry-After: 30`) | Indisponibilidade temporária ou conversa ativa bloqueando exclusão—repita após o intervalo. |

## Tenants

| Método | Caminho | Descrição |
| --- | --- | --- |
| `GET` | `/v1/platform` | Lê `{ key, name }` da plataforma em nome da qual a chamada atua. |
| `GET` | `/v1/tenants` | Lista os tenants da plataforma (cursor `after`), incluindo `spendingLimitUsd`, `spendingLimitPeriod`, `spentUsd` e `spentThisMonthUsd` de cada tenant. |
| `POST` | `/v1/tenants` | Cria um tenant (`externalTenantId`, `name`, `owners` opcional, `spendingLimitUsd` opcional, `spendingLimitPeriod` opcional: `TOTAL` ou `MONTH`; `201 Created` ou `409 tenant_exists`). |
| `GET` | `/v1/tenants/{externalTenantId}` | Lê dados do tenant, donos (com `addresses` e `confirmedAt`), `spendingLimitUsd`, `spendingLimitPeriod`, `spentUsd` e `spentThisMonthUsd`. |
| `PATCH` | `/v1/tenants/{externalTenantId}` | Atualiza `name`, `owners` (substitui a lista), `spendingLimitUsd` (`null` limpa campos opcionais) ou `spendingLimitPeriod` (`TOTAL` ou `MONTH`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/people` | Apaga uma pessoa (`{ "externalTenantId", "externalPersonId" }`) em todos os agentes do tenant que a conhecem. |

## Apps conectados e chaves

| Método | Caminho | Descrição |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/apps` | Lista os apps conectados ao tenant com permissões, chaves ativas (apenas metadados) e contagem de falhas de webhook. |
| `POST` | `/v1/tenants/{externalTenantId}/apps` | Conecta um app (`name`, `grants` opcional) e emite sua primeira chave (`201`, devolve `{ key, clientId, clientSecret, app }` uma única vez). |
| `GET` | `/v1/tenants/{externalTenantId}/apps/{appId}` | Lê um app conectado. |
| `PATCH` | `/v1/tenants/{externalTenantId}/apps/{appId}` | Atualiza `name` ou `webhookUrl` (`null` faz o app buscar avisos; devolve `webhookSecret` uma vez ao definir a primeira URL). |
| `PUT` | `/v1/tenants/{externalTenantId}/apps/{appId}/grants/{externalAgentId}` | Concede ou altera acesso a um agente (`{ receivesUnrequested, changesAgent }`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/apps/{appId}/grants/{externalAgentId}` | Remove o acesso do app àquele agente. |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/keys` | Cria uma chave adicional para o app (`{ name }`, `201`). |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/keys/{keyId}/replace` | Cria uma chave substituta mantendo a anterior válida por `daysTogether` (`1`, `7` ou `30`, `201`). |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/keys/{keyId}/revoke` | Revoga a chave imediatamente (trabalhos abertos do app continuam). |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/webhook-secret/replace` | Rotaciona o segredo de assinatura do webhook do app, assinando com ambos por `daysTogether` (`1`, `7` ou `30`). |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/try` | Envia um aviso `APP_TRIED` ao `webhookUrl` do app e retorna `{ delivered, status }`. |
| `GET` | `/v1/tenants/{externalTenantId}/apps/{appId}/notices` | Lista até 20 avisos recentes do app (apenas metadados, sem texto de conversa). |
| `POST` | `/v1/tenants/{externalTenantId}/apps/{appId}/notices/retry` | Reenvia imediatamente avisos com falha do app. |

## Agentes e números de WhatsApp

| Método | Caminho | Descrição |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/agents` | Lista os agentes do tenant (cursor `after`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents` | Cria um agente em `SETUP` (`201 Created`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/summaries` | Lê configuração completa mais `workInProgress`, `activeToday` e `hasConversations` de até 50 agentes do tenant. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}` | Lê as opções completas do agente, `spendingLimitPeriod`, `spentUsd` e `spentThisMonthUsd`. |
| `PATCH` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}` | Atualiza opções do agente, sai do setup (`leaveSetup: true`) ou alterna `status` (`ACTIVE` / `INACTIVE`) e `open`. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/capabilities` | Lista as capabilities disponíveis e a configuração atual do agente em cada uma. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/number` | Lê o estado do número de WhatsApp do agente, QR code e código de pareamento (`Cache-Control: no-store`). |
| `PUT` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/number` | Conecta ou reconecta o número de WhatsApp do agente (`{ "number": "+..." }`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/number/disconnect` | Desconecta o número de WhatsApp do agente sem liberá-lo (`DISCONNECTED`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/number` | Libera o número de WhatsApp, que deixa de ser do agente. |
| `GET` | `/v1/numbers` | Lista os números de WhatsApp dos tenants da plataforma que já estiveram conectados e não estão conectados agora, de agentes não desativados (cursor `after`; percorra páginas até `next` ser `null`, `Cache-Control: no-store`). |

## Ajuda da Equipe

| Método | Caminho | Descrição |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/team` | Lista os membros da equipe do tenant na ordem de consulta. |
| `POST` | `/v1/tenants/{externalTenantId}/team` | Adiciona alguém à equipe (`name`, `addresses`, `mayAnswer`, `mayApprove`, `mayTake`, `subject` opcional; `201`). |
| `PUT` | `/v1/tenants/{externalTenantId}/team/order` | Reordena a equipe do tenant (`memberIds`, listando cada membro uma vez). |
| `PATCH` | `/v1/tenants/{externalTenantId}/team/{memberId}` | Atualiza dados do membro (um número novo em `addresses` volta o estado para `INVITED` para nova apresentação). |
| `DELETE` | `/v1/tenants/{externalTenantId}/team/{memberId}` | Remove o membro da lista da equipe (`204`). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team` | Lê o `state` de confirmação (`INVITED`, `CONFIRMED`, `WRONG_NUMBER`, `REFUSED`) de cada membro com este agente. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team-settings` | Lê `routing` (`SUBJECT_THEN_ORDER` ou `ORDER`), `waitMinutes`, `whenNoAnswer` (`NEXT` ou `SAME`), `emailOwners` e `ownerFallback`. |
| `PATCH` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team-settings` | Atualiza como este agente escolhe e aguarda respostas da equipe. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team-questions` | Lista perguntas pendentes (e com `since`, respondidas/encerradas) sem identificar o cliente (query: `since`, `role`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/team-questions/{questionId}/answer` | Responde a uma pergunta pendente (`{ "text": "..." }`), retomando a conversa com a resposta. |

## Base de Conhecimento, regras e estudo

| Método | Caminho | Descrição |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/sources` | Lista as fontes da Base de Conhecimento do tenant (`SITE`, `FILE`, `NOTE`) com datas de verificação, erros e estado do estudo de arquivos. |
| `POST` | `/v1/tenants/{externalTenantId}/sources` | Adiciona um `SITE` web, URL de `FILE` ou `NOTE` da equipe (`language`: `PORTUGUESE`, `ENGLISH` ou `OTHER`; `201`). |
| `POST` | `/v1/tenants/{externalTenantId}/sources/files?fileName=...&language=...` | Envia um arquivo (bytes brutos no corpo, até 25 MiB; PDF de até 200 páginas, JPEG/PNG ou áudio de até 5 minutos) à Base de Conhecimento (`201`). |
| `PUT` | `/v1/tenants/{externalTenantId}/sources/{sourceId}/file?language=...` | Substitui um arquivo enviado na Base de Conhecimento (`204`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/sources/{sourceId}` | Remove uma fonte da Base de Conhecimento (`204`). |
| `GET` | `/v1/tenants/{externalTenantId}/rules` | Lista regras de negócio confirmadas (`STUDY` ou `OWNER`) em vigor no tenant. |
| `POST` | `/v1/tenants/{externalTenantId}/rules` | Adiciona uma regra do dono (`text`, `externalAgentIds` opcional; `201`). |
| `PATCH` | `/v1/tenants/{externalTenantId}/rules/{ruleId}` | Atualiza `text` ou `externalAgentIds` de uma regra. |
| `DELETE` | `/v1/tenants/{externalTenantId}/rules/{ruleId}` | Remove uma regra de negócio (`204`). |
| `GET` | `/v1/tenants/{externalTenantId}/study` | Lê o último estudo da Base de Conhecimento do tenant (`WAITING`, `READING`, `DONE`, `PARTIAL`, `FAILED`), declarações extraídas, propostas e itens não lidos. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/study` | Lê o estudo do tenant comparado à configuração atual de um agente específico. |
| `POST` | `/v1/tenants/{externalTenantId}/study` | Inicia um estudo de todas as fontes do tenant (ou repete um arquivo enviado com `{ "sourceId": "..." }`). |
| `PUT` | `/v1/tenants/{externalTenantId}/study/statements/{statementId}/decision` | Confirma (`YES`, com `correction` opcional), recusa (`NO`) ou limpa (`null`) uma declaração do estudo. |

## Sites

| Método | Caminho | Descrição |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/sites` | Lista os sites registrados do tenant, o estado por agente, o resultado do login, `waitingPages` e `freeActions` liberadas. |
| `POST` | `/v1/tenants/{externalTenantId}/sites` | Registra um site (`address`, `guidance` até 4.000 caracteres, `usedBy`: `TEAM` ou `EVERYONE`, `externalAgentIds` opcional e `signIn` selado opcional). |
| `GET` | `/v1/tenants/{externalTenantId}/sites/{siteId}` | Lê um site registrado (nunca devolve credenciais secretas). |
| `PATCH` | `/v1/tenants/{externalTenantId}/sites/{siteId}` | Atualiza `address`, `guidance`, `usedBy`, `externalAgentIds` ou `signIn` (trocar `address` sem novo `signIn` remove o login guardado). |
| `DELETE` | `/v1/tenants/{externalTenantId}/sites/{siteId}` | Remove o site (`204`). Os agentes param de usá-lo, e o que foi lido nele é apagado. O que a sua equipe corrigiu continua. |
| `PUT` | `/v1/tenants/{externalTenantId}/sites/{siteId}/on` | Liga ou desliga o site para um agente (`{ externalAgentId, isOn }`, devolvendo `{ canceledSends }`). |
| `PUT` | `/v1/tenants/{externalTenantId}/sites/{siteId}/sign-in` | Substitui `user`, `password` e `authenticatorKey` opcional (`204`). |
| `POST` | `/v1/tenants/{externalTenantId}/sites/{siteId}/sign-in/test` | Testa o login no site (`202 Accepted`; resultado em `signInResult`). |
| `GET` | `/v1/tenants/{externalTenantId}/sites/approvals?externalAgentId=...` | Lista aprovações pendentes de formulários nos sites usados por um agente. |
| `GET` | `/v1/tenants/{externalTenantId}/sites/{siteId}/approvals` | Lista envios pendentes (`PENDING` ou `MAYBE_SENT`) de um site. |
| `POST` | `/v1/tenants/{externalTenantId}/sites/{siteId}/approvals/{approvalId}` | Aprova ou rejeita o envio no site (`decision`: `APPROVED` ou `REJECTED`, `allowAlways`, `decidedBy`). |
| `POST` | `/v1/tenants/{externalTenantId}/sites/{siteId}/approvals/{approvalId}/arrival` | Informa se um envio `MAYBE_SENT` chegou ao site (`arrived`, `decidedBy`). |
| `GET` | `/v1/tenants/{externalTenantId}/sites/{siteId}/waiting-pages` | Lista páginas lidas atrás de login que aguardam confirmação antes de responderem perguntas. |
| `POST` | `/v1/tenants/{externalTenantId}/sites/{siteId}/waiting-pages/confirm` | Confirma `versionIds` (`{ versionIds, decidedBy }`) para uso nas respostas. |
| `POST` | `/v1/tenants/{externalTenantId}/sites/{siteId}/waiting-pages/refuse` | Recusa `versionIds` (`{ versionIds, decidedBy }`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/sites/{siteId}/free-actions/{actionId}` | Remove uma ação liberada da lista do site (`204`). |

## Pedidos, trabalho, arquivos e eventos outbox

| Método | Caminho | Descrição |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests` | Envia um `OBJECTIVE`, `CONVERSATION`, `FACT` ou `MESSAGE` (`201` criado, `200` repetição idempotente). Retorna `{ work: [...], next: null }`. |
| `PATCH` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests/{externalRequestId}` | Atualiza um pedido aberto em andamento. Retorna `{ work: [...], next: null }`. |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests/{externalRequestId}/cancel` | Cancela um pedido aberto e avisa quem já foi contatado (exige corpo JSON, mesmo `{}`). Retorna `{ work: [...], next: null }`. |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/work` | Lista trabalhos abertos do agente (query: `capability`, cursor `after`). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/{workId}` | Lê um trabalho (aberto ou fechado) com participantes, aprovações e resultado. |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/questions/{questionId}/answer` | Responde a um `QUESTION_ASKED` (`{ "answer" }` ou `{ "unknown": true }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/{workId}/approvals/{approvalId}/approver` | Define ou troca o aprovador de um OK pendente (`204`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/{workId}/confirm` | Confirma ou recusa um `CONFIRMATION_REQUESTED` (`{ "confirmed": true }` ou `{ "confirmed": false, "reason" }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/settle` | Conclui ou cancela trabalhos abertos (`{ "decision": "FINISH" \| "CANCEL", "capability"?: "..." }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/files?fileName=...` | Envia arquivo para referenciar em `files` de um pedido (bytes brutos no corpo, MIME em `Content-Type`; `201`, enviado apenas em conversas privadas). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/events` | Busca **apenas eventos não entregues** guardados por até 30 dias (query: `workId`, cursor `after`). |

## Pessoas, grupos e conversas

| Método | Caminho | Descrição |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/people/find` | Procura uma pessoa conhecida pelo endereço de canal no corpo JSON. |
| `PATCH` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/people` | Atualiza `name`, `timeZone` e/ou `registered` de uma pessoa. |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/people/identify` | Vincula endereços (e `registered` ou `confirmationText` opcionais) a uma pessoa, associa `externalPersonId` a `personId` ou registra pessoa `trial: true` por 24 h no Web Channel (apenas plataforma). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/people/prove-address` | Envia código na conversa privada da pessoa para comprovar posse de um endereço (`text` exige `{code}`, opcionais `{number}` e `{agentNumber}`; emite `ADDRESS_PROVEN`). |
| `DELETE` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/people` | Apaga tudo sobre uma pessoa neste agente (`204`, ou `503 conversation_busy` com `Retry-After: 30`; emite `PERSON_ERASED`). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups` | Lista os grupos de uma pessoa (`externalPersonId` ou `personId` na query) ou os grupos em que o número do agente está (cursor `after`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups` | Cria um grupo definido pelo app com membros conhecidos (`201`). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}` | Lê detalhes e membros do grupo. |
| `PATCH` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}` | Renomeia um grupo. |
| `PUT` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}/participation` | Define participação em grupo de WhatsApp (`BLOCKED`, `OBSERVE` ou `PARTICIPATE`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}/quiet-notice` | Pede uma vez o evento `GROUP_QUIET` quando ninguém escrever no grupo por `afterSeconds`. |
| `PUT` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}/members` | Adiciona membro ao grupo. |
| `DELETE` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}/members` | Remove membro do grupo. |
| `DELETE` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/groups/{groupId}` | Apaga o grupo com sua conversa, arquivos e memória (`204`, ou `503 conversation_busy`). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/conversations/return` | Devolve uma conversa da equipe do tenant para o Jarvix Runtime (`204`). |

## Web Channel

| Método | Caminho | Descrição |
| --- | --- | --- |
| `GET` | `/v1/web/origins` | Lê as origens web autorizadas na plataforma para páginas do Web Channel. |
| `PUT` | `/v1/web/origins` | Substitui as origens autorizadas (`{ "origins": ["https://app.example.com"] }`, até 50). |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/web/accesses` | Emite `{ token, expiresAt }` de 10 minutos no Web Channel para `{ person }`. |
| `GET` | `/web/v1/events` | Stream Server-Sent Events (`message`, `activity`, `conversation`; retoma via `Last-Event-ID`). Usa o token `Bearer` da pessoa no Web Channel. |
| `POST` | `/web/v1/messages` | Envia mensagem no Web Channel (`TEXT`, `SELECTION`, `REACTION` ou `FILE`, mais `context` opcional para aquele turno; retorna `429 daily_limit` com `resetsAt` acima de `webDailyMessageLimit`). |
| `POST` | `/web/v1/files?fileName=...` | Envia arquivo a partir da conversa no Web Channel. |
| `GET` | `/web/v1/files/{fileId}` | Baixa arquivo da conversa no Web Channel. |

## Capabilities e ações da plataforma

| Método | Caminho | Descrição |
| --- | --- | --- |
| `PUT` | `/v1/capabilities/{name}` | Cria (`201`) ou substitui (`200`) uma capability de plataforma feita de instruções (`kind: "PLATFORM"`). |
| `PUT` | `/v1/capabilities/{name}/allowed` | Libera uma capability instalada do núcleo ou da comunidade para os agentes da plataforma (`204`, ou `404 unknown_capability`). |
| `DELETE` | `/v1/capabilities/{name}/allowed` | Retira a permissão de uma capability instalada na plataforma (`204`, `404 unknown_capability` ou `409 capability_in_use`). |
| `GET` | `/v1/capabilities` | Lista os manifestos das capabilities registradas pela plataforma. |
| `GET` | `/v1/capabilities/{name}` | Lê uma capability registrada com manifesto e instruções. |
| `PUT` | `/v1/actions` | Substitui as ações declaradas das ferramentas MCP da plataforma (`approval`: `FREE` ou `REQUIRED`, `runs`, `approver` opcional). |

## MCP, A2A e saúde

| Método | Caminho | Descrição |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/mcp` | Servidor MCP Streamable HTTP sem sessão expondo as dez ferramentas de trabalho nas revisões `2026-07-28` e `2025-11-25` no mesmo endereço (outros métodos retornam `405 Allow: POST`; agente desconhecido retorna `404 {"error":"unknown_agent"}`). |
| `GET` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/a2a/.well-known/agent-card.json` | Agent Card A2A por agente anunciando a skill `work`. |
| `POST` | `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/a2a` | Endpoint JSON-RPC A2A por agente (`SendMessage`, `GetTask`, `ListTasks`, `CancelTask`; exige `A2A-Version: 1.0`). |
| `GET` | `/health` | Verificação pública de liveness (`200`). |
| `GET` | `/ready` | Verificação pública de readiness (`200` ou `503`). |

## SDK em TypeScript (`@agentjarvix/sdk` `0.7.0`)

O SDK oficial em código aberto ([agentjarvix/jarvix-sdk](https://github.com/agentjarvix/jarvix-sdk), Apache-2.0) traz
contratos tipados, schemas Zod, cliente de navegador do Web Channel, verificação Standard Webhooks, validação OAuth e de
cabeçalhos, utilitários de arquivos MCP e definição de capabilities:

```sh
npm install @agentjarvix/sdk@0.7.0
```

A versão `0.7.0` continua aceitando tudo o que um app enviava com `0.6.0` e acrescenta:

- **`spendingLimitPeriod` (`"TOTAL"` ou `"MONTH"`) e `spentThisMonthUsd`** em tenants e agentes (e em cada item de
  `TenantPage`), permitindo que o limite de uso conte o custo acumulado de modelos e máquinas desde o primeiro dia
  (`"TOTAL"`, padrão quando omitido) ou apenas o mês UTC corrente (`"MONTH"`, retomando automaticamente no mês
  seguinte).
- **`keptDocuments` (padrão `false`) e `keptDocumentsLimit` (`1`–`10000`, padrão `50`)** nos agentes, permitindo que uma
  pessoa ou grupo peça na conversa para o agente guardar documentos e links, listá-los ou esquecê-los e responder com
  base neles depois nas próprias conversas (não dentro de um trabalho em andamento; apenas links quando o agente usa
  armazenamento de arquivos próprio; ativar `keptDocuments` exige o `knowledge-base` registrado para todos os agentes da
  plataforma—ou retorna `409 knowledge_base_not_registered`—além das quatro ações de leitura declaradas como `FREE` em
  `PUT /v1/actions`).
- **`sitesByConversation`** nos agentes (padrão `false`), permitindo que uma pessoa peça na conversa para o agente usar
  um site indicado por ela—digitando o próprio login por um link de uso único no chat privado quando preciso e
  aguardando o OK dela antes de qualquer envio lá.
- **`addresses` em `Tenant.owners`**, além dos contratos `NamedPlatform` (`GET /v1/platform`) e `StoppedNumberPage`
  (`GET /v1/numbers`).

Requer **Node.js 26.15.1 ou superior** (`@agentjarvix/sdk/web-channel` também roda no navegador) e usa apenas módulos ES
com importações por subcaminho (`./contract`, `./web-channel`, `./webhook`, `./access`, `./mcp`, `./capability`,
`./ownership`, `./overture`, `./region-boundary`). Enquanto a versão começar com `0`, instale a versão exata. Veja o
[README do `jarvix-sdk`](https://github.com/agentjarvix/jarvix-sdk#readme) para as dependências opcionais de cada
subcaminho.

## Próximos passos

- Consulte todos os 23 eventos de webhook na [Referência de eventos](./events-reference.md).
- Veja exemplos ponta a ponta em [Pedidos e trabalho](./requests-and-work.md) e [Webhooks](./webhooks.md).
