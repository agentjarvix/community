---
id: mcp
title: MCP
description: Conecte um cliente de IA ao servidor MCP de cada agente no Jarvix e exponha as ferramentas MCP da sua plataforma com cabeçalhos verificados.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/pt/docs/mcp/
---

# MCP

O Jarvix suporta o **Model Context Protocol (MCP)** nas duas direções: seu cliente de IA pode chamar qualquer agente no
Jarvix como um servidor MCP por agente (atendendo às revisões `2026-07-28` e `2025-11-25` no mesmo endereço), e o Jarvix
pode chamar os servidores MCP da sua plataforma (e os [Jarvix Services](./services-overview.md)) para ler dados e
executar ações aprovadas.

## Chamar um agente via MCP

Cada agente expõe um endpoint MCP Streamable HTTP sem sessão (`POST`) em
`$JARVIX_URL/v1/tenants/{externalTenantId}/agents/{externalAgentId}/mcp` (`https://api.agentjarvix.com` com a chave de um
app conectado, ou o endereço da plataforma como plataforma):

```json
{
  "mcpServers": {
    "jarvix": {
      "url": "${JARVIX_URL}/v1/tenants/northside-fitness/agents/front-desk/mcp",
      "headers": { "Authorization": "Bearer ${JARVIX_TOKEN}" }
    }
  }
}
```

Em `JARVIX_TOKEN`, você pode colar a **chave** de um app conectado diretamente no cabeçalho `Authorization: Bearer`
(desde que o app tenha permissão para `{externalAgentId}`) ou usar um JWT Bearer OAuth 2.0 de **10 minutos**. Use chaves
apenas em servidores e ferramentas—nunca em código de página ou navegador. Uma chave revogada para de funcionar na hora.

Trabalhos abertos via MCP compartilham os mesmos estados `OPEN`/`CLOSED` e avisos assinados de webhook do REST e do A2A.
Como o endereço já identifica `{externalTenantId}` e `{externalAgentId}`, os schemas das ferramentas MCP omitirão esses
dois campos automaticamente. Gestão de tenants, apps, agentes, pessoas e grupos permanece na API REST.

As duas revisões MCP (`2026-07-28` e `2025-11-25`) usam o mesmo endereço e acesso Bearer. Sua biblioteca cliente escolhe
a revisão—sem configuração no Runtime—e ambas recebem as mesmas dez ferramentas, resultados JSON e códigos de erro. Os
[Jarvix Services](./services-overview.md) também atendem às duas revisões no mesmo endereço. Apenas `POST` é aceito;
qualquer outro método HTTP retorna `405` com `Allow: POST`. Arquivos não trafegam pelo MCP: envie-os em
`POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/files` e passe apenas o `fileId` no pedido.

### Ferramentas MCP disponíveis

Todas as dez ferramentas devolvem os mesmos JSONs e recusas das rotas REST equivalentes:

| Ferramenta | Descrição |
| --- | --- |
| `send_request` | Envia um `OBJECTIVE`, `CONVERSATION`, `FACT` ou `MESSAGE` (dentro de `request`). Idempotente por `externalRequestId`. |
| `change_request` | Atualiza um pedido aberto em andamento (apenas o que mudou; listas substituem, `null` remove). |
| `cancel_request` | Cancela o trabalho aberto de um pedido e avisa quem já foi contatado. |
| `answer_question` | Responde a um `QUESTION_ASKED` (dentro de `answer`, ou `{ "unknown": true }` para perguntar à equipe do tenant). |
| `name_approver` | Define ou troca quem dá o OK pendente de um `APPROVAL_REQUESTED`. |
| `confirm_objective` | Confirma ou recusa o resultado de um `CONFIRMATION_REQUESTED` (dentro de `confirmation`). |
| `finish_or_cancel_work` | Decide o destino do trabalho aberto (`FINISH` ou `CANCEL`, opcionalmente filtrado por `capability`). |
| `get_work` | Lê um trabalho (aberto ou fechado) com participantes, aprovações e resultado. |
| `list_work` | Lista os trabalhos em andamento do agente, opcionalmente filtrados por `capability`. |
| `list_outbox_events` | Lista eventos de webhook não entregues guardados para o agente. |

### Tratamento de erros no MCP

Verifique sempre o **código de erro**, nunca o texto da mensagem:

- **Recusas de ferramenta:** chegam como resultado da ferramenta com `isError: true`, cujo texto contém o mesmo JSON de
  recusa da API REST. Inspecione o campo `error` (como `"invalid_request"` ou `"unknown_work"`), nunca `message`.
- **Erros de protocolo MCP:** verifique o código numérico JSON-RPC—`-32602` para ferramenta desconhecida e `-32603` para
  falha interna do Runtime.
- **Agente desconhecido (`404`):** ambas as revisões recebem HTTP `404` com `{"error":"unknown_agent"}` quando o tenant
  ou agente não existe (ou `403` `{"error":"only_platform"}` quando um app conectado não tem permissão para aquele
  agente). O cliente oficial fixado em `2026-07-28` exibe `"Version negotiation failed"` nesses casos—mais um motivo
  para checar o código HTTP/erro e nunca o texto.

## Permitir que o Jarvix chame as ferramentas MCP da sua plataforma

O servidor MCP da sua plataforma não é uma capability—os agentes do Runtime usam suas ferramentas nos tenants da
plataforma (em todos os agentes, em agentes escolhidos ou nos que o ativarem em `services`) para consultar agendas,
emitir cobranças ou ler dados em tempo real. Sua plataforma declara quais ações exigem OK ou são livres via
`PUT /v1/actions` sempre que inicia (toda ação não declarada exige OK).

A URL e o escopo do servidor MCP ficam no **registro da sua plataforma** (não há rota REST para criá-lo ou alterá-lo).
Informe o endereço no onboarding ou escreva para [contact@agentjarvix.com](mailto:contact@agentjarvix.com) para
atualizá-lo. Se um servidor for registrado como **público** (sem chave, como um servidor público de documentação), o
Runtime envia apenas a chamada da ferramenta—sem `Authorization` e sem cabeçalhos `x-jarvix-*`—e segue as conversas sem
suas ferramentas se ele não responder.

Em toda chamada a um servidor MCP autenticado, **o Jarvix Runtime preenche os cabeçalhos de contexto—nunca o modelo**:

| Cabeçalho | Significado |
| --- | --- |
| `x-jarvix-platform` | Nome verificado da plataforma. |
| `x-jarvix-tenant` | `externalTenantId` do tenant. |
| `x-jarvix-agent` | `externalAgentId` do agente (obrigatório nas execuções de agente via `readServiceCaller`; opcional em rotas exclusivas da plataforma via `readPlatformCaller`). |
| `x-jarvix-person` | `externalPersonId` da pessoa, ou `personId` do Runtime quando ela não tem ID externo. |
| `x-jarvix-runtime-person` | `personId` interno do Runtime (UUIDv7), enviado em toda chamada com pessoa—sempre o ID do Runtime, mesmo quando `x-jarvix-person` traz seu `externalPersonId`. |
| `x-jarvix-time-zone` | Fuso horário IANA da pessoa (ou do agente quando o da pessoa não é conhecido). |
| `x-jarvix-person-groups` | IDs dos grupos da pessoa separados por vírgula, em conversa privada (até 256 IDs). |
| `x-jarvix-runtime-person-groups` | IDs internos dos grupos da pessoa no Runtime (UUIDv7), separados por vírgula em execução `CONVERSATION` privada (até 256 IDs). |
| `x-jarvix-group` | ID do grupo quando a chamada parte de uma conversa em grupo. |
| `x-jarvix-runtime-group` | ID interno do grupo no Runtime (UUIDv7) quando uma execução `CONVERSATION` parte de um chat em grupo. |
| `x-jarvix-group-members` | IDs dos membros do grupo separados por vírgula (até 256 IDs). |
| `x-jarvix-run` | Tipo da execução atual (`CONVERSATION`, `WORK`, `COMPOSITION` ou `CAPTURE`). |
| `x-jarvix-work` | `workId` atual (UUIDv7), quando dentro de um trabalho. |
| `x-jarvix-message` | ID da mensagem (UUIDv7) que despertou a execução. |
| `x-jarvix-context-id` | O `id` do contexto de página do Web Channel enviado junto com a mensagem respondida. Confirme que a pessoa pode ver o recurso apontado. |
| `x-jarvix-agent-access` | Definido como `true` apenas em conversa privada com alguém listado em `agentDataPeople` do agente. |

Os valores viajam codificados com percent-encoding. **Verifique quem chamou antes de confiar em qualquer cabeçalho
`x-jarvix-*`:** em toda chamada autenticada, o Jarvix Runtime envia um JWT Bearer OAuth 2.0 em
`Authorization: Bearer <token>`. Valide esse JWT primeiro no JWKS do provedor OAuth (`RS256`, `ES256` ou `PS256`),
conferindo `iss`, `aud`, `exp` e `client_id`, e responda `401` quando ausente ou inválido. Só aceite que
`x-jarvix-platform` nomeie outra plataforma quando o JWT verificado pertencer ao próprio Jarvix Runtime; caso contrário,
vincule a chamada ao `platformId` do token.

Nos cabeçalhos de lista (`x-jarvix-person-groups`, `x-jarvix-runtime-person-groups` e `x-jarvix-group-members`), cada ID
é codificado separadamente antes da junção por vírgula, de modo que um ID pode conter `%2C`. Sempre **divida por `,`
primeiro e decodifique cada item** com `decodeURIComponent` (cabeçalho vazio `""` representa lista vazia `[]`; cabeçalho
ausente indica que a lista não foi enviada).

No Node.js 26.15.1+, instale `@agentjarvix/sdk` (`npm install @agentjarvix/sdk@0.7.0`) e use `createAccessVerifier` e
`readServiceCaller` de `@agentjarvix/sdk/access` (`readPlatformCaller` nos endereços que apenas o código da plataforma
chama para o tenant inteiro):

```ts
import {
  AccessKeysUnavailable,
  AccessRefused,
  CallerHeaderInvalid,
  CallerRefused,
  createAccessVerifier,
  readServiceCaller,
  type ServiceCaller,
} from "@agentjarvix/sdk/access";

const verify = createAccessVerifier({
  issuer: process.env.OAUTH_ISSUER!,
  audience: process.env.MCP_AUDIENCE!,
  jwksUri: process.env.OAUTH_JWKS_URI!,
});

async function authenticateMcpCall(request: Request): Promise<ServiceCaller | Response> {
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return new Response("Unauthorized", { status: 401 });

  let platformId: string;
  try {
    platformId = await verify(auth.slice(7));
  } catch (error) {
    if (error instanceof AccessRefused) return new Response("Unauthorized", { status: 401 });
    if (error instanceof AccessKeysUnavailable) return new Response("Service Unavailable", { status: 503 });
    throw error;
  }

  try {
    // Só confie em x-jarvix-platform para outra plataforma quando o JWT verificado for do Jarvix Runtime.
    return readServiceCaller(request.headers, {
      platformId,
      trusted: platformId === process.env.JARVIX_RUNTIME_CLIENT_ID,
    });
  } catch (error) {
    if (error instanceof CallerRefused) return new Response("Forbidden", { status: 403 });
    if (error instanceof CallerHeaderInvalid) return new Response("Bad Request", { status: 400 });
    throw error;
  }
}
```

No Web Channel, uma ferramenta MCP sua também pode devolver uma `ProposedAction` (`ProposedActionSchema` em
`@agentjarvix/sdk/contract`) no campo `action` do conteúdo estruturado—descrevendo uma rota da própria aplicação
(`POST`/`PUT`/`PATCH`/`DELETE`), `body` opcional e `changes` (`{ label, before, after }`)—para a página exibir um botão
de confirmação que executa na sessão da própria pessoa sem o modelo escrever nada disso.

## Passar arquivos sem passar pelo modelo

Recibos, PDFs e planilhas trafegam entre o Jarvix Runtime e servidores MCP como recursos de arquivo MCP
(`@agentjarvix/sdk/mcp`; veja o [README do `jarvix-sdk`](https://github.com/agentjarvix/jarvix-sdk#readme) para as
dependências opcionais), de modo que os bytes nunca passam pelo modelo de linguagem.

## Próximos passos

- Delegue trabalho a partir de um agente existente com [A2A](./a2a.md).
- Conheça os serviços MCP multi-tenant prontos em [Services](./services-overview.md).
