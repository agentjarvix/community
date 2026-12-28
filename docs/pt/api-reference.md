---
id: api-reference
title: Referência da API
description: Referência completa dos endpoints HTTP, MCP e A2A do Jarvix Runtime, autenticação, erros e módulos do @agentjarvix/sdk.
kind: reference
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/pt/docs/api-reference/
---

# Referência da API

URL base do serviço hospedado: `https://api.agentjarvix.com`.

Todas as rotas em `/v1/*` autenticam com `Authorization: Bearer $JARVIX_TOKEN` e usam corpos em JSON
(`Content-Type: application/json`). O caminho simples é usar a **chave da aplicação** diretamente em servidores e
ferramentas (nunca no código de uma página no navegador; uma chave revogada para de funcionar em até 10 minutos). Se
preferir acessos curtos, troque a chave no endpoint de token OAuth 2.0 por um JWT Bearer válido por **10 minutos** e
renove-o antes de expirar. Parâmetros de caminho (como `externalTenantId` ou `externalRequestId`) ficam restritos à
aplicação autenticada.

## Respostas de erro

Verifique sempre o **código de erro**, nunca o texto da mensagem:

- Em respostas da API HTTP (e em recusas de ferramentas MCP retornadas com `isError: true`), inspecione o campo JSON
  `error` (por exemplo `"invalid_request"`), nunca os textos de `message`.
- Em erros de protocolo MCP, verifique o código numérico JSON-RPC (`-32602` para ferramenta desconhecida e `-32603`
  para falha interna do Runtime); verifique o código, nunca o texto. Para um tenant desconhecido, o endpoint MCP devolve
  HTTP `404` com `{"error":"unknown_tenant"}` tanto para clientes `2026-07-28` quanto `2025-11-25` (o cliente oficial
  fixado em `2026-07-28` exibe `"Version negotiation failed"` em vez disso—continue verificando o código).

| Status | Formato do corpo | Significado |
| --- | --- | --- |
| `400` | `{ "error": "invalid_request", "fields": [{ "field", "message" }] }` | Falha de validação de schema, divergência entre corpo e caminho ou pré-condição de domínio (como pessoa nova sem `addresses` ou capability desligada em `capabilitySettings`). |
| `401` | `{ "error": "unauthorized" }` | Credencial Bearer ausente, inválida ou expirada. |
| `404` | `{ "error": "unknown_tenant" }` (ou `unknown_request`, `unknown_work`, `unknown_person`, `unknown_group`, `unknown_question`, `unknown_approval`, `unknown_capability`) | Recurso não existe para esta aplicação. |
| `409` | `{ "error": "tenant_exists" }` (ou `request_conflict` com `fields`, `capability_installed`, `capability_in_use`, `missing_model`, `group_not_on_tenant_number`, `address_already_theirs`, `address_of_tenant`, `address_not_registered`) | Conflito com o estado atual do recurso ou regra de domínio. |
| `503` | `{ "error": "access_check_unavailable" }`, `{ "error": "channel_unavailable" }` ou `{ "error": "conversation_busy" }` (com `Retry-After: 30`) | Indisponibilidade temporária na verificação de acesso, canal indisponível ou conversa ativa bloqueando exclusão—tente novamente após o intervalo. |

## Tenants

| Método | Caminho | Descrição |
| --- | --- | --- |
| `POST` | `/v1/tenants` | Cria um tenant (`201 Created`, ou `409 tenant_exists`). `status` não é aceito em `POST` (`400`). |
| `GET` | `/v1/tenants/{externalTenantId}` | Lê a configuração completa do tenant. |
| `PATCH` | `/v1/tenants/{externalTenantId}` | Atualiza configurações do tenant (`null` restaura o padrão de campos opcionais; `status` é aceito aqui). Cada chave em `capabilities` substitui a entrada inteira daquela capability. |

## Pedidos e trabalho

| Método | Caminho | Descrição |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/requests` | Envia `OBJECTIVE`, `CONVERSATION`, `FACT` ou `MESSAGE` (`201` criado, `200` reenvio idempotente). Aceita `people`, `groups` (`{ groupId, text }`) e `files` (`{ fileId, caption? }`). Retorna `{ work: [...], next: null }` (`work: []` para `FACT` e `MESSAGE`). |
| `PATCH` | `/v1/tenants/{externalTenantId}/requests/{externalRequestId}` | Altera um pedido aberto (`goal`, `people`, `groups`, `files`, `approver`, `deadline`, `capabilitySettings`, `resultSchema`, etc.). Retorna `{ work: [...], next: null }`. |
| `POST` | `/v1/tenants/{externalTenantId}/requests/{externalRequestId}/cancel` | Cancela um pedido aberto e avisa os participantes já contatados. Exige corpo JSON (mesmo `{}`; `reason` é opcional; sem corpo retorna `400`). Retorna `{ work: [...], next: null }`. |
| `GET` | `/v1/tenants/{externalTenantId}/work` | Lista trabalhos em andamento (query: `capability`, cursor `after`). |
| `GET` | `/v1/tenants/{externalTenantId}/work/{workId}` | Lê um trabalho com participantes, aprovações e resultado. |
| `POST` | `/v1/tenants/{externalTenantId}/questions/{questionId}/answer` | Responde um `QUESTION_ASKED` (`{ "answer" }` ou `{ "unknown": true }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/work/{workId}/approvals/{approvalId}/approver` | Define ou substitui quem aprova um OK pendente (`204`). |
| `POST` | `/v1/tenants/{externalTenantId}/work/{workId}/confirm` | Confirma ou recusa um `CONFIRMATION_REQUESTED` (`{ "confirmed": true }` ou `{ "confirmed": false, "reason" }`, `204`). |
| `POST` | `/v1/tenants/{externalTenantId}/work/settle` | Conclui ou cancela trabalhos abertos (`{ "decision": "FINISH" | "CANCEL", "capability"?: "..." }`, `204`). |

## Arquivos

| Método | Caminho | Descrição |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/files?fileName=...` | Sobe um arquivo para referenciar na lista `files` de um pedido. Envie os bytes crus no corpo com o tipo MIME em `Content-Type`; retorna `201` com `{ fileId, contentType, byteSize, fileName? }`. Enviado apenas em conversas privadas, nunca em grupos. |

## Eventos (outbox)

| Método | Caminho | Descrição |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/events` | Lista **apenas eventos não entregues** guardados por até 30 dias (query: `workId`, cursor `after`). |

## Pessoas

| Método | Caminho | Descrição |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/people/find` | Busca uma pessoa conhecida por endereço de canal no corpo (mantém telefones fora dos logs de URL). |
| `PATCH` | `/v1/tenants/{externalTenantId}/people` | Atualiza `name` e/ou `timeZone` de uma pessoa. |
| `POST` | `/v1/tenants/{externalTenantId}/people/identify` | Vincula endereços a uma pessoa ou associa seu `externalPersonId` a um `personId` do Runtime. O campo opcional `confirmationText` é enviado uma vez para cada endereço após a vinculação; se o canal não conseguir enviar, retorna `503 channel_unavailable`, mas os endereços já ficam vinculados. |
| `POST` | `/v1/tenants/{externalTenantId}/people/prove-address` | Pede a uma pessoa que prove que um endereço é dela: ela recebe um código na conversa privada que já tem e o envia de volta a partir desse novo endereço (`text` deve conter `{code}`; `{number}` para o endereço a provar e `{tenantNumber}` para onde o código é enviado; retorna `204`, `409` ou `503 channel_unavailable`; emite `ADDRESS_PROVEN` ao confirmar). |
| `DELETE` | `/v1/tenants/{externalTenantId}/people` | Apaga tudo sobre uma pessoa no tenant (`204`, ou `503 conversation_busy` com `Retry-After: 30`; emite `PERSON_ERASED`). |

## Grupos

| Método | Caminho | Descrição |
| --- | --- | --- |
| `GET` | `/v1/tenants/{externalTenantId}/groups` | Com `externalPersonId` ou `personId` na query, lista os grupos daquela pessoa; sem parâmetro de pessoa, lista os grupos em que o número do tenant está (cursor `after` opcional). |
| `POST` | `/v1/tenants/{externalTenantId}/groups` | Cria um grupo lógico da aplicação com membros conhecidos (`201`). |
| `GET` | `/v1/tenants/{externalTenantId}/groups/{groupId}` | Lê detalhes e membros de um grupo. |
| `PATCH` | `/v1/tenants/{externalTenantId}/groups/{groupId}` | Renomeia um grupo. |
| `PUT` | `/v1/tenants/{externalTenantId}/groups/{groupId}/participation` | Altera como o Runtime participa de um grupo de WhatsApp no número do tenant. |
| `PUT` | `/v1/tenants/{externalTenantId}/groups/{groupId}/members` | Adiciona um membro ao grupo. |
| `DELETE` | `/v1/tenants/{externalTenantId}/groups/{groupId}/members` | Remove um membro do grupo. |
| `DELETE` | `/v1/tenants/{externalTenantId}/groups/{groupId}` | Apaga um grupo com sua conversa, arquivos e memória (`204`, ou `503 conversation_busy` com `Retry-After: 30`). |

## Conversas

| Método | Caminho | Descrição |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/conversations/return` | Devolve ao Jarvix Runtime uma conversa que estava com a equipe do tenant (`204`). |

## Capabilities da aplicação

| Método | Caminho | Descrição |
| --- | --- | --- |
| `PUT` | `/v1/capabilities/{name}` | Cria (`201`) ou substitui (`200`) uma capability da aplicação feita só de instruções. |
| `PUT` | `/v1/capabilities/{name}/allowed` | Libera uma capability instalada (núcleo ou comunidade) para os tenants da sua aplicação (`204`, ou `404 unknown_capability`). |
| `DELETE` | `/v1/capabilities/{name}/allowed` | Retira a permissão de uma capability instalada para os tenants da sua aplicação (`204`, `404 unknown_capability` ou `409 capability_in_use` com `message` listando os tenants que ainda têm a capability, ligada ou desligada). |
| `GET` | `/v1/capabilities` | Lista os manifestos das capabilities registradas pela sua aplicação. |
| `GET` | `/v1/capabilities/{name}` | Lê uma capability registrada com seu manifesto e instruções. |

## Ações da aplicação

| Método | Caminho | Descrição |
| --- | --- | --- |
| `PUT` | `/v1/actions` | Chame sempre que sua aplicação iniciar para substituir as ações MCP declaradas (quais exigem aprovação e em quais tipos de execução cada uma pode ser usada). |

## MCP, A2A e saúde

| Método | Caminho | Descrição |
| --- | --- | --- |
| `POST` | `/v1/tenants/{externalTenantId}/mcp` | Servidor MCP Streamable HTTP sem estado expondo as dez ferramentas de trabalho para as revisões MCP `2026-07-28` e `2025-11-25` no mesmo endereço (o cliente escolhe a revisão; até 16 MiB por chamada; arquivos passam por `POST /files` com `fileId`; outros métodos retornam `405 Allow: POST`; tenant desconhecido retorna `404` `{"error":"unknown_tenant"}`). |
| `GET` | `/v1/tenants/{externalTenantId}/a2a/.well-known/agent-card.json` | Agent Card A2A anunciando a skill `work` (entrada `application/json`; saída `application/json` e `text/plain`). |
| `POST` | `/v1/tenants/{externalTenantId}/a2a` | Endpoint A2A JSON-RPC (`SendMessage`, `GetTask`, `ListTasks`, `CancelTask`; exige o cabeçalho `A2A-Version: 1.0`; sem streaming ou notificações push). |
| `GET` | `/health` | Verificação de saúde sem autenticação (`200`). |

## SDK em TypeScript (`@agentjarvix/sdk`)

O SDK em TypeScript de código aberto ([agentjarvix/jarvix-sdk](https://github.com/agentjarvix/jarvix-sdk), Apache-2.0)
reúne contratos tipados, schemas Zod, verificação Standard Webhooks, validação de acesso OAuth e cabeçalhos, helpers de
MCP e definições de capabilities:

```sh
npm install @agentjarvix/sdk
```

Ele exige **Node.js 26.15.1 ou superior** e usa apenas ES modules, com imports por submódulo (sem import da raiz).
Enquanto a versão começar com `0`, instale uma versão exata. Veja o
[README do `jarvix-sdk`](https://github.com/agentjarvix/jarvix-sdk#readme) para a lista completa de submódulos e o que
cada um precisa instalado.

## Próximos passos

- Consulte todos os 20 eventos de webhook na [Referência de eventos](./events-reference.md).
- Veja exemplos completos em [Pedidos e trabalho](./requests-and-work.md) e [Webhooks](./webhooks.md).
