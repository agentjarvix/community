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
MCP por tenant, e o Jarvix pode chamar o servidor MCP do seu aplicativo (e os
[Jarvix Services](./services-overview.md)) para consultar dados e executar ações aprovadas.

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
| `x-jarvix-person` | `externalPersonId` da pessoa (ou `personId` do Runtime se não houver um). |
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
lista vazia `[]`; cabeçalho ausente significa que a lista não foi enviada):

```ts
import { createRemoteJWKSet, jwtVerify } from "jose";

const jwks = createRemoteJWKSet(new URL(process.env.OAUTH_JWKS_URI!));

function decodeHeader(headers: Headers, name: string): string | undefined {
  const raw = headers.get(name);
  return raw === null ? undefined : decodeURIComponent(raw);
}

function decodeIdList(headers: Headers, name: string): string[] | undefined {
  const raw = headers.get(name);
  if (raw === null) return undefined;
  // Separe em "," ANTES de decodificar: o Runtime codifica cada ID separadamente, então um ID pode conter "%2C".
  return raw === "" ? [] : raw.split(",").map((item) => decodeURIComponent(item.trim()));
}

async function authenticateMcpCall(request: Request) {
  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return new Response("Unauthorized", { status: 401 });

  let clientId: unknown;
  try {
    const { payload } = await jwtVerify(auth.slice(7), jwks, {
      issuer: process.env.OAUTH_ISSUER!,
      audience: process.env.MCP_AUDIENCE!,
      algorithms: ["RS256", "ES256", "PS256"],
      requiredClaims: ["exp"],
    });
    clientId = payload.client_id;
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }

  if (typeof clientId !== "string" || !clientId) {
    return new Response("Unauthorized", { status: 401 });
  }

  // Só confie em x-jarvix-application quando o JWT verificado pertencer ao Jarvix Runtime.
  const trustedRuntime = clientId === process.env.JARVIX_RUNTIME_CLIENT_ID;
  try {
    const namedApp = decodeHeader(request.headers, "x-jarvix-application");
    if (trustedRuntime && !namedApp) return new Response("Bad Request", { status: 400 });
    if (!trustedRuntime && namedApp && namedApp !== clientId) {
      return new Response("Forbidden", { status: 403 });
    }
    const tenant = decodeHeader(request.headers, "x-jarvix-tenant");
    if (!tenant) return new Response("Bad Request", { status: 400 });

    return {
      application: namedApp ?? clientId,
      tenant,
      person: decodeHeader(request.headers, "x-jarvix-person"),
      personGroups: decodeIdList(request.headers, "x-jarvix-person-groups"),
      group: decodeHeader(request.headers, "x-jarvix-group"),
      groupMembers: decodeIdList(request.headers, "x-jarvix-group-members"),
      tenantAccess: request.headers.get("x-jarvix-tenant-access") === "true",
    };
  } catch {
    return new Response("Bad Request", { status: 400 });
  }
}
```

## Troca de arquivos sem passar pelo modelo

Recibos, PDFs e planilhas trafegam entre o Jarvix Runtime e servidores MCP como recursos de arquivo MCP, sem que o
conteúdo do arquivo passe pelo modelo de linguagem.

## Próximos passos

- Delegue trabalhos a partir de um agente existente com [A2A](./a2a.md).
- Conheça os serviços MCP multi-tenant prontos em [Services](./services-overview.md).
