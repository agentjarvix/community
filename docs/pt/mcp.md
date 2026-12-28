---
id: mcp
title: MCP
description: Conecte um agente ao servidor MCP de cada tenant do Jarvix e exponha as ferramentas MCP do seu app com cabeçalhos verificados.
kind: guide
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/pt/docs/mcp/
---

# MCP

O Jarvix suporta o **Model Context Protocol (MCP)** nas duas direções: seu agente pode chamar o Jarvix como servidor
MCP por tenant (servindo as revisões MCP `2026-07-28` e `2025-11-25` no mesmo endereço), e o Jarvix pode chamar o
servidor MCP do seu aplicativo (e os [Jarvix Services](./services-overview.md)) para consultar dados e executar ações
aprovadas.

## Chamar o Jarvix pelo MCP

Cada tenant expõe um endpoint MCP Streamable HTTP sem estado (`POST`) em
`https://api.agentjarvix.com/v1/tenants/{externalTenantId}/mcp`:

```json
{
  "mcpServers": {
    "jarvix": {
      "url": "https://api.agentjarvix.com/v1/tenants/academia-movimento/mcp",
      "headers": { "Authorization": "Bearer ${JARVIX_TOKEN}" }
    }
  }
}
```

Em `JARVIX_TOKEN`, o caminho simples é copiar e usar a **chave da sua aplicação** diretamente no cabeçalho
`Authorization: Bearer`. Use a chave apenas em servidores e ferramentas—nunca no código de uma página no navegador.
Uma chave revogada para de funcionar em até 10 minutos. Se preferir acessos curtos, você pode trocar a chave no
endpoint OAuth 2.0 por um token Bearer JWT válido por **10 minutos** e renová-lo antes de expirar.

Trabalhos abertos por MCP compartilham exatamente os mesmos estados (`OPEN`/`CLOSED`) e avisos assinados de webhook
que REST e A2A. O gerenciamento de tenants, pessoas e grupos permanece na API REST.

As duas revisões MCP (`2026-07-28` e `2025-11-25`) usam o mesmo endereço e o mesmo acesso Bearer. Sua biblioteca
cliente escolhe a revisão—não há nada para configurar no Runtime—e ambas recebem as mesmas dez ferramentas, resultados
JSON e códigos de erro. Os quatro [Jarvix Services](./services-overview.md) também servem as duas revisões no mesmo
endereço. Apenas `POST` é aceito; qualquer outro método HTTP retorna `405` com `Allow: POST`. Uma chamada pode ter até
16 MiB (acima do maior pedido que o contrato aceita). Arquivos não trafegam pelo MCP: envie-os por
`POST /v1/tenants/{externalTenantId}/files` e informe apenas o `fileId` no pedido.

### Ferramentas MCP disponíveis

Todas as dez ferramentas devolvem os mesmos payloads JSON e recusas dos endpoints REST equivalentes:

| Ferramenta | Descrição |
| --- | --- |
| `send_request` | Envia um `OBJECTIVE`, `CONVERSATION`, `FACT` ou `MESSAGE` (dentro de `request`). Idempotente por `externalRequestId`. |
| `change_request` | Altera um pedido em andamento (apenas os campos alterados; listas substituem e `null` remove). |
| `cancel_request` | Cancela o trabalho aberto de um pedido e avisa os participantes já contatados. |
| `answer_question` | Responde um evento `QUESTION_ASKED` (dentro de `answer`, ou `{ "unknown": true }` para perguntar à `team`). |
| `name_approver` | Define ou substitui quem dá um OK pendente de `APPROVAL_REQUESTED`. |
| `confirm_objective` | Confirma ou recusa um resultado de `CONFIRMATION_REQUESTED` (dentro de `confirmation`). |
| `finish_or_cancel_work` | Encerra trabalhos abertos (`FINISH` ou `CANCEL`, opcionalmente filtrado por `capability`). |
| `get_work` | Lê um trabalho (aberto ou fechado) com participantes, aprovações e resultado. |
| `list_work` | Lista os trabalhos em andamento do tenant, opcionalmente filtrados por `capability`. |
| `list_outbox_events` | Lista eventos de webhook não entregues mantidos para o tenant. |

### Tratamento de erros MCP

Verifique sempre o **código de erro**, nunca o texto da mensagem:

- **Recusas de ferramenta:** chegam como resultado de ferramenta com `isError: true`, cujo texto contém o mesmo JSON de
  recusa da API REST. Inspecione o campo `error` (por exemplo `"invalid_request"` ou `"unknown_work"`), nunca o texto
  de `message`.
- **Erros de protocolo MCP:** verifique o código numérico JSON-RPC—`-32602` para ferramenta desconhecida e `-32603`
  para falha interna do Runtime. Verifique o código, nunca o texto.
- **Tenant desconhecido (`404`):** as duas revisões recebem HTTP `404` com `{"error":"unknown_tenant"}`. Quando o
  cliente MCP oficial está fixado em `2026-07-28`, ele exibe o texto próprio `"Version negotiation failed"` em vez disso—
  mais um motivo para conferir o código de erro e nunca o texto.

## Deixar o Jarvix chamar as ferramentas MCP do seu app

O servidor MCP do seu aplicativo não é uma capability—o Jarvix usa suas ferramentas nos tenants da sua aplicação (ou em
um subconjunto escolhido) para consultar agenda, emitir cobranças ou ler dados do domínio.

A URL e o escopo de tenants do seu servidor MCP são configurados no **cadastro da sua aplicação** (não há rota REST
para cadastrá-los). Informe a URL no onboarding ou escreva para
[contact@agentjarvix.com](mailto:contact@agentjarvix.com) para atualizar.

Em toda chamada MCP, **quem preenche os cabeçalhos de contexto é o Jarvix Runtime, nunca o modelo**:

| Cabeçalho | Significado |
| --- | --- |
| `x-jarvix-application` | ID verificado da aplicação. |
| `x-jarvix-tenant` | `externalTenantId` do tenant. |
| `x-jarvix-person` | `externalPersonId` da pessoa, ou `personId` do Runtime se a pessoa não tiver `externalPersonId`. |
| `x-jarvix-runtime-person` | Próprio `personId` (UUIDv7) do Runtime, enviado em toda chamada de ferramenta que tem pessoa—sempre o ID do Runtime, mesmo quando `x-jarvix-person` traz seu `externalPersonId`. |
| `x-jarvix-time-zone` | Fuso IANA da pessoa, quando conhecido. |
| `x-jarvix-person-groups` | IDs de grupos da pessoa (separados por vírgula) em conversa privada. |
| `x-jarvix-group` | ID do grupo quando a chamada nasce em uma conversa de grupo. |
| `x-jarvix-group-members` | IDs dos membros do grupo (separados por vírgula) em chamada de grupo. |
| `x-jarvix-run` | Tipo de execução atual (`CONVERSATION`, `WORK`, `COMPOSITION` ou `CAPTURE`). |
| `x-jarvix-work` | `workId` atual (UUIDv7), quando dentro de um trabalho. |
| `x-jarvix-message` | ID da mensagem que disparou a execução (UUIDv7), quando acordada por mensagem. |
| `x-jarvix-tenant-access` | Enviado como `true` apenas em conversa privada com alguém listado em `tenantDataPeople`. |

Os valores trafegam percent-encoded. **Verifique quem está chamando antes de ler qualquer cabeçalho `x-jarvix-*`:** em
toda chamada MCP, o Jarvix Runtime envia um JWT Bearer OAuth 2.0 em `Authorization: Bearer <token>` (obtido via
`client_credentials` com asserção assinada `private_key_jwt` para o `scope` e/ou `audience` configurados do seu
servidor). Valide primeiro esse JWT com o JWKS do provedor OAuth (`RS256`, `ES256` ou `PS256`), conferindo `iss`,
`aud`, `exp` e `client_id`, e responda `401` sempre que a credencial estiver ausente ou inválida. Só confie em
`x-jarvix-application` para nomear outra aplicação quando o JWT verificado pertencer ao Jarvix Runtime; caso contrário,
vincule a chamada ao próprio `client_id` do token.

Nos cabeçalhos de lista (`x-jarvix-person-groups` e `x-jarvix-group-members`), o Runtime codifica cada ID
separadamente antes de juntá-los com vírgulas, então um ID pode conter uma vírgula codificada (`%2C`). Sempre **separe
na vírgula (`,`) primeiro e só depois decodifique cada item** com `decodeURIComponent` (cabeçalho vazio `""` significa
lista vazia `[]`; cabeçalho ausente significa que a lista não foi enviada).

Em Node.js 26.15.1+, instale `@agentjarvix/sdk` (`npm install @agentjarvix/sdk`) e use `createAccessVerifier` e
`readServiceCaller` de `@agentjarvix/sdk/access` para fazer as duas verificações com segurança (`readServiceCaller`
devolve `x-jarvix-person` em `personId`; leia `x-jarvix-runtime-person` diretamente de `request.headers` se o seu
servidor também precisar do ID interno da pessoa no Runtime):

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

  let applicationId: string;
  try {
    applicationId = await verify(auth.slice(7));
  } catch (error) {
    if (error instanceof AccessRefused) return new Response("Unauthorized", { status: 401 });
    if (error instanceof AccessKeysUnavailable) return new Response("Service Unavailable", { status: 503 });
    throw error;
  }

  try {
    // Só confie em x-jarvix-application quando o JWT verificado pertencer ao Jarvix Runtime.
    return readServiceCaller(request.headers, {
      applicationId,
      trusted: applicationId === process.env.JARVIX_RUNTIME_CLIENT_ID,
    });
  } catch (error) {
    if (error instanceof CallerRefused) return new Response("Forbidden", { status: 403 });
    if (error instanceof CallerHeaderInvalid) return new Response("Bad Request", { status: 400 });
    throw error;
  }
}
```

## Troca de arquivos sem passar pelo modelo

Recibos, PDFs e planilhas trafegam entre o Jarvix Runtime e servidores MCP como recursos de arquivo MCP
(`@agentjarvix/sdk/mcp`; veja no [README do `jarvix-sdk`](https://github.com/agentjarvix/jarvix-sdk#readme) o que
instalar junto), sem que o conteúdo do arquivo passe pelo modelo de linguagem.

## Próximos passos

- Delegue trabalhos a partir de um agente existente com [A2A](./a2a.md).
- Conheça os serviços MCP multi-tenant prontos em [Services](./services-overview.md).
