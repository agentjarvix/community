---
id: coding-agent-skill
title: Use seu agente de código
description: Configure o Jarvix no seu app ou escreva uma capability em um prompt no Claude Code, Grok Build (Cursor), Codex ou Lovable.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/pt/docs/coding-agent-skill/
---

# Use seu agente de código

Você pode conectar o Jarvix a um aplicativo existente—ou criar o esqueleto de uma capability—direto no Claude Code,
Grok Build (ex-Cursor), Codex ou Lovable. Cada prompt aponta seu agente de código para `agentjarvix.com/llms.txt` ou
para a versão em Markdown da página de Devs para que ele leia o contrato exato da API.

## Adicionar o Jarvix a um app existente

Antes, em `console.agentjarvix.com`, crie a conta e o agente, ligue o WhatsApp e crie a chave do app. O seu agente de
código também vai precisar do endereço do agente, que fica em **Apps ligados**. Criar tenants pela API é só para uma
plataforma registrada pelo Jarvix.

Cole este prompt no **Claude Code**, **Grok Build (Cursor)** ou **Codex**:

```text
Adicione o Jarvix a este app.
Já criei a conta e o agente em console.agentjarvix.com
e liguei o WhatsApp lá.
Leia agentjarvix.com/llms.txt e:
1. faça o app mandar pedidos ao agente (confirmar horário,
   cobrar resposta, avisar cliente);
2. receba o resultado num webhook, verificando a assinatura.
A chave do app fica nos segredos, como JARVIX_TOKEN.
Se não estiver lá, me peça para guardar. Nunca me peça para colar aqui.
O endereço do agente fica em Apps ligados, no painel. Me peça se precisar.
Me pergunte antes de qualquer cobrança.
```

## Criar um app novo no Lovable

No **Lovable**, o link inicia um aplicativo novo, então use este prompt:

```text
Crie um app para o meu negócio com o Jarvix.
Já criei a conta e o agente em console.agentjarvix.com e liguei o WhatsApp lá.
Leia agentjarvix.com/llms.txt. O app manda pedidos ao agente (confirmar horário, cobrar resposta, avisar cliente)
e recebe o resultado num webhook. A chave do app fica nos segredos, como JARVIX_TOKEN:
me peça para guardar lá, nunca para colar aqui.
O endereço do agente fica em Apps ligados, no painel. Me peça se precisar. Me pergunte antes de qualquer cobrança.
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

## Peça ao Jarvix pelo seu agente de código

Cole este bloco no `AGENTS.md` ou no `CLAUDE.md` do seu projeto. A partir daí, quando o seu app precisar de algo que
o Jarvix não faz, ou encontrar um erro nele, o seu agente de código abre uma issue em
[`agentjarvix/community`](https://github.com/agentjarvix/community). O bloco fica em inglês, a língua das issues.

```markdown
## Requests to Jarvix

When this project needs something Jarvix doesn't do, or finds an error in it,
open an issue at https://github.com/agentjarvix/community.

- First, check whether it already exists:
  `gh issue list -R agentjarvix/community --state all --search "<subject>"`. If it does, comment there.
- One issue per need, in English, with `gh issue create -R agentjarvix/community`.
  Start the title with `[Request]` for a need or `[Bug]` for an error.
- Without `gh`, give the person the form to fill in:
  https://github.com/agentjarvix/community/issues/new?template=app-request.yml for a request,
  https://github.com/agentjarvix/community/issues/new?template=bug-report.yml for a bug.
- In a request, say what the app needs, what happens without it, whether it blocks real customers,
  and how to know that it is solved.
- In a bug, say what happened, what you expected and how to reproduce it.
- Describe the need, not the solution.
- The repository is PUBLIC: no customer names or data, phone numbers, conversations, passwords,
  keys or internal addresses. Leave out this project's name if it isn't public.
- Before you publish, show the person the text and wait for their OK.
- Security problems don't go in an issue: follow
  https://github.com/agentjarvix/community/blob/main/SECURITY.md.
- The answer comes in the issue itself.
```

Ele usa o GitHub CLI (`gh`) com login. Sem ele, abra você mesmo o
[formulário de pedido](https://github.com/agentjarvix/community/issues/new?template=app-request.yml) ou o
[de bug](https://github.com/agentjarvix/community/issues/new?template=bug-report.yml). A resposta vem na própria
issue, e nem todo pedido vira parte do Jarvix.

## O que o seu agente de código lê

- `https://agentjarvix.com/llms.txt` — índice da documentação publicada por idioma.
- `https://agentjarvix.com/pt/docs/llms.txt` e `llms-full.txt` — índice em português e corpus completo em Markdown.
- `https://agentjarvix.com/pt/desenvolvedores.md` — visão técnica direta com exemplos de REST, webhook, MCP e capability.

## Próximos passos

- Veja como [Tenants, agentes e apps](./tenants.md), [Pedidos e trabalho](./requests-and-work.md) e [Webhooks](./webhooks.md) trabalham juntos.
- Leia [Escrever uma capability](./write-a-capability.md) para registrar capabilities de plataforma só de instruções pela API.
