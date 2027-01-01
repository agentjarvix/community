<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/jarvix-logo-dark.svg">
    <img src="./assets/jarvix-logo-light.svg" alt="Jarvix" height="56">
  </picture>
</p>

# Jarvix: o runtime de agentes de IA que resolve as coisas com pessoas

[English](README.md) · **Português** · [Español](README.es.md)

Dê ao seu app um agente que resolve as coisas com pessoas. Seu software já sabe trabalhar com dados e sistemas.
Agora ele também sabe trabalhar com pessoas.

Seu app manda um objetivo. O Jarvix conversa com quem for preciso no **WhatsApp, Telegram, Microsoft Teams, Slack e
Discord**, cobra resposta, negocia, pede o seu OK antes de fechar e devolve o resultado no seu webhook, com a prova.

**[agentjarvix.com](https://agentjarvix.com/pt/)** · [Para devs](https://agentjarvix.com/pt/desenvolvedores/) ·
[Documentação](https://agentjarvix.com/pt/docs/) · [Capacidades](https://agentjarvix.com/pt/capacidades/) ·
[Serviços](https://agentjarvix.com/pt/servicos/) · [Discussões](https://github.com/agentjarvix/community/discussions) ·
[contact@agentjarvix.com](mailto:contact@agentjarvix.com)

**[Peça acesso →](https://agentjarvix.com/pt/#acesso)** As contas do serviço hospedado abrem por ordem de chegada.

<picture>
  <source media="(max-width: 700px) and (prefers-color-scheme: dark)" srcset="./assets/hero-dark-mobile.png">
  <source media="(max-width: 700px)" srcset="./assets/hero-light-mobile.png">
  <source media="(prefers-color-scheme: dark)" srcset="./assets/hero-dark.png">
  <img src="./assets/hero-light.png" width="100%" alt="Um app manda ao Jarvix o objetivo 'Ache quem cubra o plantão de sábado, das 19h às 7h'. O Jarvix fala com 15 médicos ao mesmo tempo, uma conversa para cada um, no WhatsApp, no Telegram e no Teams. O Dr. Lee não pode, o Dr. Okafor está viajando e a Dra. Marina confirma. O Jarvix devolve WORK_CLOSED ao webhook do app: plantão com a Dra. Marina, 15 contatados, 4 responderam, com a confirmação dela como prova. A imagem está em inglês.">
</picture>

## O que o Jarvix faz

Responder perguntas, qualquer bot responde. O Jarvix resolve coisas que dependem de várias pessoas, de alguns dias de
conversa e do seu OK.

| Objetivo que o app manda | O que acontece | O que volta |
|---|---|---|
| "Ache quem cubra o plantão de sábado, das 19h às 7h." | O Jarvix fala com 15 médicos ao mesmo tempo, uma conversa para cada um. Quando o primeiro aceita, confirma com ele e avisa os outros que a vaga foi preenchida. | "Dra. Marina confirmou o plantão. 15 contatados, 4 responderam." Com a confirmação dela. |
| "Consiga três orçamentos para a reforma da recepção, até R$ 18 mil, e negocie." | Pede orçamento a vários fornecedores, mantém cada proposta separada, negocia dentro do seu limite e pede o seu OK com as condições exatas. | "Fechado com a Obra Certa por R$ 16.400, em 3x. Você aprovou às 14h12." Com as três propostas. |
| "Descubra quem consegue trocar o servidor do escritório esta semana e acompanhe." | Pergunta à equipe e aos prestadores quem pode, combina dia e hora, cobra quando atrasa e confere no fim. | "Servidor trocado na quinta por Rafael. Ele confirmou e mandou a foto." Com a prova. |

Dados e sistemas já têm API. Pessoas, não. O Jarvix é a API para a parte do trabalho que depende de pessoas.

## Como o seu app se conecta

```mermaid
flowchart LR
    app["Seu app"]
    subgraph ways["Três entradas"]
        rest["API REST + webhooks"]
        mcp["MCP"]
        a2a["A2A"]
    end
    jarvix(["Jarvix Runtime"])
    channels["WhatsApp · Telegram · Teams<br/>Slack · Discord"]
    people(("Pessoas"))
    app --> rest & mcp & a2a
    rest & mcp & a2a --> jarvix
    jarvix <--> channels <--> people
    jarvix -. "WORK_CLOSED: resultado + prova, assinado" .-> app
    classDef jx fill:#FF4D17,stroke:#FF4D17,color:#111110
    class jarvix jx
```

| | |
|---|---|
| **API REST + webhooks** | Mande um objetivo e receba eventos assinados de volta (`WORK_CLOSED`, com o resultado e a prova). [Início rápido](https://agentjarvix.com/pt/docs/quickstart/) · [Webhooks](https://agentjarvix.com/pt/docs/webhooks/) |
| **MCP** | Seu agente de código ou app de IA passa conversas ao Jarvix como uma ferramenta. [Guia de MCP](https://agentjarvix.com/pt/docs/mcp/) |
| **A2A** | De agente para agente: o seu agente delega ao Jarvix a parte humana do trabalho. [Guia de A2A](https://agentjarvix.com/pt/docs/a2a/) |

Multi-tenant desde o primeiro dia: mandatos, aprovações, memória por pessoa e por grupo, um agente por app. Pela API,
o seu app cuida dos clientes dele (tenants), das pessoas e grupos de cada um e do trabalho.

## Um trabalho, do começo ao fim

```mermaid
sequenceDiagram
    participant App as Seu app
    participant J as Jarvix
    participant P as Pessoas
    participant O as Você (o dono)
    App->>J: Objetivo: meta, prazo, resultSchema
    J->>P: Abre uma conversa para cada pessoa
    P-->>J: Respostas, propostas, dúvidas
    Note over J,P: Espera dias se for preciso e cobra quem some
    J->>O: Pede o seu OK com as condições exatas
    O-->>J: Aprovado
    J->>P: Confirma com o escolhido e encerra os outros contatos
    J-->>App: WORK_CLOSED: resultado no seu formato, com a prova
```

## Um exemplo curto

Para entrar, [peça acesso](https://agentjarvix.com/pt/#acesso). A sua conta vem com uma chave da aplicação, usada como
`JARVIX_TOKEN`, e o segredo que assina os seus webhooks. Depois, mande um objetivo:

```bash
curl -X POST "$JARVIX_URL/v1/tenants/academia-norte/agents/recepcao/requests" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "kind": "OBJECTIVE",
    "externalTenantId": "academia-norte",
    "externalAgentId": "recepcao",
    "externalRequestId": "pintura-fachada",
    "goal": "Consiga três orçamentos para pintar a fachada até sexta",
    "onBehalfOf": {
      "externalPersonId": "dona-da-academia",
      "name": "Ana Lima",
      "addresses": [{ "channel": "WHATSAPP", "address": "+12125550199" }]
    },
    "resultSchema": {
      "type": "object",
      "properties": {
        "quotes": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": { "provider": { "type": "string" }, "price": { "type": "number" } },
            "required": ["provider", "price"]
          }
        }
      },
      "required": ["quotes"]
    }
  }'
```

O Jarvix encontra os pintores pelo serviço de prestadores, ou você lista quem procurar em `people`. Quando o trabalho
termina, o seu webhook recebe um `WORK_CLOSED` assinado (aqui resumido), com o resultado em `payload.work.outcome`:

```json
{
  "event": "WORK_CLOSED",
  "workId": "0193f1a2-7c4e-7b1d-9a5e-3f2b8c6d4e10",
  "payload": {
    "work": {
      "status": "CLOSED",
      "outcome": {
        "result": "RESOLVED",
        "evidence": { "type": "PARTICIPANT_CONFIRMATION" },
        "data": {
          "quotes": [
            { "provider": "Pintura Brilho", "price": 2400 },
            { "provider": "Cores do Sul", "price": 2850 },
            { "provider": "Fachada Nova", "price": 2990 }
          ]
        }
      }
    }
  }
}
```

Outros campos moldam o trabalho: `people` (com quem falar), `approver` (quem dá o OK), `capabilitySettings` (limites,
como até onde vai uma negociação) e `deadline`. Com quantas pessoas o Jarvix fala ao mesmo tempo é uma configuração do
tenant, `maximumActiveContacts`. O [início rápido](https://agentjarvix.com/pt/docs/quickstart/) vai do tenant à
conferência da assinatura, e [Pedidos e trabalho](https://agentjarvix.com/pt/docs/requests-and-work/) explica mandatos,
aprovações e mudanças.

## Como fica uma conversa

<picture>
  <source media="(max-width: 700px) and (prefers-color-scheme: dark)" srcset="./assets/conversation-dark-mobile.png">
  <source media="(max-width: 700px)" srcset="./assets/conversation-light-mobile.png">
  <source media="(prefers-color-scheme: dark)" srcset="./assets/conversation-dark.png">
  <img src="./assets/conversation-light.png" width="100%" alt="Duas conversas de uma academia inventada, a Momentum Fitness. Na primeira, no WhatsApp, o Jarvix pede à Hudson Coatings para pintar a fachada até sexta; eles pedem US$ 640, o Jarvix pede US$ 550, eles oferecem US$ 570 e o Jarvix concorda, sujeito ao OK do dono. Nota: pediram US$ 640, limite US$ 600, combinado em US$ 570, esperando o seu OK. Na segunda, no Telegram, o Jarvix manda a Sam, o dono, três orçamentos: Brightline US$ 480, Hudson US$ 570, Main Street US$ 595. Sam escolhe a Hudson, e o Jarvix confirma US$ 570 começando amanhã às 8h e manda o resultado ao app, com a prova. A imagem está em inglês.">
</picture>

A Momentum Fitness, a Hudson Coatings e Sam são inventados. O Jarvix negocia dentro do limite que você deu, pede o seu
OK com as condições exatas e guarda cada orçamento como prova.

## Capacidades e serviços

```mermaid
flowchart TB
    agent(["O seu agente Jarvix"])
    subgraph caps["Capacidades: o que ele sabe fazer"]
        people["Trabalhar com pessoas<br/>follow-up · aviso com confirmação · entrevista<br/>negociação · conversas delegadas · passar para a equipe · imagens"]
        business["Entender o dono e o negócio<br/>informações do negócio · leitura de mídia · aprendizado"]
        world["Agir no mundo real<br/>pesquisa na internet · computador próprio · ligações · e-mail<br/>agenda · compras e pagamentos · sinais do mundo"]
    end
    subgraph svcs["Serviços: assuntos prontos por MCP"]
        services["lembretes · finanças · prestadores · cidades do mundo"]
    end
    agent --> people & business & world
    agent --> services
    classDef jx fill:#FF4D17,stroke:#FF4D17,color:#111110
    class agent jx
```

**Capacidades** são o que o agente sabe fazer, em três frentes:
- **Trabalhar com pessoas:** follow-up, aviso com confirmação, entrevista, negociação, conversas delegadas, passar para
  a equipe e imagens.
- **Entender o dono e o negócio:** informações do negócio, leitura de mídia (áudios, fotos e PDFs) e aprendizado.
- **Agir no mundo real:** pesquisa na internet, computador próprio (isolado por cliente e por pessoa, cobrado à parte),
  ligações, e-mail, agenda, compras e pagamentos, e sinais do mundo.

Cada agente liga e desliga as capacidades para cada cliente do seu app. São skills turbinadas: instruções mais
ferramentas, gatilhos, limites, aprovação e resultado tipado, no formato aberto Agent Plugins.
[Veja o catálogo](https://agentjarvix.com/pt/capacidades/).

**Serviços** conhecem um assunto e oferecem funções prontas por MCP: lembretes, finanças, prestadores e cidades do
mundo. O Jarvix chama os serviços sozinho, e qualquer agente que fala MCP também pode usá-los.
[Veja os serviços](https://agentjarvix.com/pt/servicos/).

## Hospedado

Sem servidor e sem chave de provedor de IA: a IA vem incluída. Você paga pelo que usa.

## Partes abertas

| Projeto | O que é | Situação |
|---|---|---|
| **[Jarvix SDK](https://github.com/agentjarvix/jarvix-sdk)** | Contratos e tipos para integrar e para escrever capacidades. `npm i @agentjarvix/sdk` | Código aberto (Apache-2.0) |
| **[Jarvix Capabilities](https://github.com/agentjarvix/jarvix-capabilities)** | O que o agente sabe fazer, no formato aberto Agent Plugins. | Código aberto (Apache-2.0) |
| **[Jarvix Services](https://github.com/agentjarvix/jarvix-services)** | Serviços MCP prontos: cidades, prestadores, lembretes, finanças. Funcionam com qualquer agente. | Código aberto (Apache-2.0) |
| **[Jarvix Docs](docs/)** | A fonte da documentação pública. | Público |

O Jarvix Runtime tem código fechado e roda hospedado.

## Feito com Jarvix

- **[Jarvix Assistente](https://agentjarvix.com/pt/assistente/)**: um assistente pessoal no WhatsApp que resolve
  problemas do dia a dia, guarda lembretes e anota gastos. [Fale com ele no WhatsApp](https://wa.me/554531978883).
- **[Keuron](https://keuron.ai)**: avisa um médico depois do outro quando surge um achado crítico, até alguém assumir.
- **[Asaph](https://agentasaph.com)**: confirma no WhatsApp quem joga no domingo e avisa os outros.
- **Treinaldo**: manda lembretes de mensalidade, confirma aulas e responde quem quer treinar.
- **[Epeople](https://epeople.com.br)**: leva o Jarvix aos seus produtos de saúde.
- **[Kavor](https://agentkavor.com)**: espaço visual para agentes de código; pelo Jarvix, os agentes falam com você no
  WhatsApp.

## Participe

| Se você quer… | Vá para |
|---|---|
| Pedir o que o seu app precisa que o Jarvix faça | [Pedido de um app](https://github.com/agentjarvix/community/issues/new?template=app-request.yml) |
| Deixar o seu agente de código abrir pedidos e relatos de bug | [Peça ao Jarvix pelo seu agente de código](https://agentjarvix.com/pt/docs/coding-agent-skill/#pe%C3%A7a-ao-jarvix-pelo-seu-agente-de-c%C3%B3digo) |
| Sugerir uma ideia e discutir | [Ideias](https://github.com/agentjarvix/community/discussions/categories/ideas) |
| Perguntar como algo funciona | [Perguntas e respostas](https://github.com/agentjarvix/community/discussions/categories/q-a) |
| Mostrar o que você fez com o Jarvix | [Mostre o que fez](https://github.com/agentjarvix/community/discussions/categories/show-and-tell) |
| Relatar um problema que dá para reproduzir | [Relato de bug](https://github.com/agentjarvix/community/issues/new?template=bug-report.yml) |
| Apontar um erro ou uma falta na documentação | [Documentação](https://github.com/agentjarvix/community/issues/new?template=documentation.yml) |
| Acompanhar as novidades | [Anúncios](https://github.com/agentjarvix/community/discussions/categories/announcements) |
| Relatar uma vulnerabilidade | [Relato privado de vulnerabilidade](https://github.com/agentjarvix/community/security/advisories/new) |

Uma ideia aberta começa nas Discussões, onde outras pessoas acrescentam contexto e votam. Uma necessidade concreta vai
para o formulário de pedido. Relatos de segurança ficam sempre privados. Os formulários estão em inglês, e você pode
escrever em português. Veja como um pedido anda em [CONTRIBUTING.md](CONTRIBUTING.md).

## Leia no seu idioma

| | English | Português | Español |
|---|---|---|---|
| Site | [agentjarvix.com/en](https://agentjarvix.com/en/) | [agentjarvix.com/pt](https://agentjarvix.com/pt/) | [agentjarvix.com/es](https://agentjarvix.com/es/) |
| Para devs | [Developers](https://agentjarvix.com/en/developers/) | [Desenvolvedores](https://agentjarvix.com/pt/desenvolvedores/) | [Desarrolladores](https://agentjarvix.com/es/desarrolladores/) |
| Documentação | [Docs](https://agentjarvix.com/en/docs/) | [Documentação](https://agentjarvix.com/pt/docs/) | [Documentación](https://agentjarvix.com/es/docs/) |
| Início rápido | [Quickstart](https://agentjarvix.com/en/docs/quickstart/) | [Início rápido](https://agentjarvix.com/pt/docs/quickstart/) | [Inicio rápido](https://agentjarvix.com/es/docs/quickstart/) |

Para agentes de IA e agentes de código: [llms.txt](https://agentjarvix.com/llms.txt) ·
[llms-full.txt](https://agentjarvix.com/llms-full.txt) · toda página também tem versão em Markdown.

## Sobre este repositório

Este é o espaço público da comunidade do Jarvix: ideias, pedidos, bugs, perguntas e anúncios. O código do Jarvix
Runtime é fechado e mantido à parte. A fonte da documentação também fica aqui, em [`docs/`](docs/).

Antes de participar, leia [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md),
[SUPPORT.md](SUPPORT.md) e [SECURITY.md](SECURITY.md). Tudo o que é publicado aqui é público: nunca inclua dados de
clientes, telefones, credenciais ou endereços internos.

