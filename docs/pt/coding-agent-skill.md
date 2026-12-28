---
id: coding-agent-skill
title: Use seu agente de código
description: Configure o Jarvix no seu app ou escreva uma capability em um prompt no Claude Code, Grok Build (Cursor), Codex ou Lovable.
kind: guide
lastReviewedAt: 2026-12-25
canonicalUrl: https://agentjarvix.com/pt/docs/coding-agent-skill/
---

# Use seu agente de código

Você pode conectar o Jarvix a um aplicativo existente—ou criar o esqueleto de uma capability—direto no Claude Code,
Grok Build (ex-Cursor), Codex ou Lovable. Cada prompt aponta seu agente de código para `agentjarvix.com/llms.txt` ou
para a versão em Markdown da página de Devs para que ele leia o contrato exato da API.

## Adicionar o Jarvix a um app existente

Cole este prompt no **Claude Code**, **Grok Build (Cursor)** ou **Codex**:

```text
Adicione o Jarvix a este app.
Leia agentjarvix.com/llms.txt e:
1. crie o agente do meu negócio no Jarvix;
2. conecte o WhatsApp, o Telegram e o Discord;
3. faça o app mandar pedidos (confirmar horário,
   cobrar resposta, avisar cliente);
4. receba o resultado num webhook.
Me pergunte antes de qualquer cobrança.
```

## Criar um app novo no Lovable

No **Lovable**, o link inicia um aplicativo novo, então use este prompt:

```text
Crie um app para o meu negócio com o Jarvix.
Leia agentjarvix.com/llms.txt e conecte o WhatsApp.
O app manda pedidos ao Jarvix (confirmar horário, cobrar resposta, avisar cliente)
e recebe o resultado num webhook. Me pergunte antes de qualquer cobrança.
```

## Planejar sua integração ou escrever uma capability

Estes são os dois prompts técnicos da página de Devs (`/pt/desenvolvedores`):

### Integrar ao meu app

```text
Leia https://agentjarvix.com/pt/desenvolvedores.md e me ajude a avaliar como integrar o Jarvix ao
meu app: o que eu mandaria como pedido, que formato de resultado eu pediria e onde o webhook entraria
no meu código.
```

### Escrever uma capability

```text
Leia https://agentjarvix.com/pt/desenvolvedores.md e me ajude a escrever uma capability do Jarvix
para [descreva o que você quer que o agente faça com as pessoas]. Gere o plugin.json e o
skills/work/SKILL.md.
```

## Links diretos "Abrir no..."

Se você criar links para essas ferramentas no seu onboarding interno, codifique o texto do prompt para URL em
`encodedPrompt` e use estes destinos. Nenhuma ferramenta envia sozinha: a pessoa revisa o texto e aperta Enter.

| Ferramenta | Formato do link |
| --- | --- |
| Claude Code | `claude-cli://open?q={encodedPrompt}` |
| Grok Build (Cursor) | `https://cursor.com/link/prompt?text={encodedPrompt}` |
| Codex | `codex://new?prompt={encodedPrompt}` |
| Lovable | `https://lovable.dev/#prompt={encodedPrompt}` |

## O que o seu agente de código lê

- `https://agentjarvix.com/llms.txt` — índice da documentação publicada por idioma.
- `https://agentjarvix.com/pt/docs/llms.txt` e `llms-full.txt` — índice em português e corpus completo em Markdown.
- `https://agentjarvix.com/pt/desenvolvedores.md` — visão técnica direta com exemplos de REST, webhook, MCP e capability.

## Próximos passos

- Veja como [Clientes (tenants)](./tenants.md), [Pedidos e trabalho](./requests-and-work.md) e [Webhooks](./webhooks.md) trabalham juntos.
- Leia [Escrever uma capability](./write-a-capability.md) para registrar capabilities só de instruções pela API.
