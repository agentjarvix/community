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

Os valores trafegam percent-encoded. Decodifique cada cabeçalho com `decodeURIComponent` no seu servidor MCP (e separe
listas por vírgula, como `x-jarvix-person-groups` e `x-jarvix-group-members`, após a leitura).

## Troca de arquivos sem passar pelo modelo

Recibos, PDFs e planilhas trafegam entre o Jarvix Runtime e servidores MCP como recursos de arquivo MCP, sem que o
conteúdo do arquivo passe pelo modelo de linguagem.

## Próximos passos

- Delegue trabalhos a partir de um agente existente com [A2A](./a2a.md).
- Conheça os serviços MCP multi-tenant prontos em [Services](./services-overview.md).
