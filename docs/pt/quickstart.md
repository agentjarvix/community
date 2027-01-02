---
id: quickstart
title: Início rápido
description: Conecte uma chave de app criada em console.agentjarvix.com (ou crie tenants e agentes como plataforma registrada), envie seu primeiro pedido e valide o webhook.
kind: tutorial
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/pt/docs/quickstart/
---

# Início rápido

Siga estes passos para sair da configuração das credenciais até receber seu primeiro evento assinado `WORK_CLOSED`.

Qual caminho e endereço valem para o seu caso (`$JARVIX_URL` nos exemplos é o endereço correspondente):

- **Cliente com chave de app do `console.agentjarvix.com` (ou página com o Web Channel):** crie sua conta e o agente em
  [console.agentjarvix.com](https://console.agentjarvix.com), ligue o WhatsApp lá e crie a chave do app (`JARVIX_TOKEN`,
  guardada nos segredos do app). Copie o endereço do agente
  (`https://api.agentjarvix.com/v1/tenants/{externalTenantId}/agents/{externalAgentId}`) em **Apps ligados** no painel,
  use `JARVIX_URL=https://api.agentjarvix.com`, **pule os passos 2 e 3** e vá direto ao **passo 4** (uma chave de app
  com permissão para alterar o agente também atualiza configurações com `PATCH` nesse endereço do agente; uma página
  alcança `/web/v1/` com o acesso de uma pessoa).
- **Plataforma registrada pelo Jarvix:** use o endereço e as credenciais de plataforma que você recebe de nós. Criar
  tenants e agentes pela API (passo 2) e todas as demais rotas `/v1/` fora de
  `/v1/tenants/{externalTenantId}/agents/{externalAgentId}/` funcionam apenas para uma plataforma registrada, no
  endereço dela.

Se você usa um agente de código (Claude Code, Grok Build / Cursor, Codex ou Lovable), também pode começar pela
[configuração em um prompt](./coding-agent-skill.md).

## 1. Configure suas credenciais

Crie sua conta, o agente, a conexão do WhatsApp e a chave do app em
[console.agentjarvix.com](https://console.agentjarvix.com) (ou use as credenciais emitidas quando o Jarvix registra a
sua plataforma):

- **Credencial da plataforma ou chave de app (`JARVIX_TOKEN`):** envie a chave de um app conectado diretamente em
  `Authorization: Bearer $JARVIX_TOKEN` na API REST, no MCP e no A2A, ou autentique-se como plataforma trocando suas
  credenciais OAuth 2.0 por um JWT Bearer válido por **10 minutos**. Guarde chaves apenas em servidores e ferramentas de
  desenvolvimento—nunca em código de página ou navegador. Uma chave revogada para de funcionar na hora.
- **Segredo do webhook (`JARVIX_WEBHOOK_SECRET`):** no formato Standard Webhooks, usado para verificar os avisos
  assinados entregues no seu endereço HTTPS.

Todas as rotas `/v1/*` usam `Authorization: Bearer $JARVIX_TOKEN`. Credenciais de plataforma gerenciam tenants, agentes
e apps conectados; a chave de um app conectado alcança apenas os agentes do seu tenant aos quais recebeu acesso.

## 2. Crie um tenant e um agente

**Apenas para plataformas registradas** (se você criou seu agente em `console.agentjarvix.com`, pule para o passo 4). Um
**tenant** representa um cliente da sua plataforma, e um **agente** é quem conversa com as pessoas para esse tenant. Com
a credencial da plataforma, crie primeiro o tenant:

```bash
curl -X POST "$JARVIX_URL/v1/tenants" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalTenantId": "northside-fitness",
    "name": "Northside Fitness"
  }'
```

Em seguida, crie um agente para esse tenant (novos agentes nascem em `SETUP` com `answers: "NAMED"` por padrão) e
ative-o com `leaveSetup: true` e `open: true`. Ligue a capability `negotiation` para que o passo 4 possa enviar
`capabilitySettings.negotiation`:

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

curl -X PATCH "$JARVIX_URL/v1/tenants/northside-fitness/agents/front-desk" \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalTenantId": "northside-fitness",
    "externalAgentId": "front-desk",
    "leaveSetup": true,
    "open": true
  }'
```

Veja [Tenants, agentes e apps](./tenants.md) para chaves de apps conectados, Base de Conhecimento, Sites, Ajuda da
Equipe e todas as opções do agente.

## 3. Conecte um canal

Se você já ligou o WhatsApp em `console.agentjarvix.com`, pule para o passo 4. Caso contrário, conecte o canal do
agente—pareie um número de WhatsApp via `PUT /v1/tenants/{externalTenantId}/agents/{externalAgentId}/number` (com o QR
code ou código de pareamento retornado) ou gere um token de conversa de 10 minutos do Web Channel via
`POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/web/accesses` para conversar direto no seu site. Veja
[Canais](./channels.md) para pareamento, sessões e streams do Web Channel.

## 4. Envie um objetivo

Envie um pedido para `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests` com `externalTenantId`,
`externalAgentId`, `goal`, `onBehalfOf`, `approver`, `deadline` e um `resultSchema` descrevendo os dados estruturados
esperados. Na primeira vez em que citar uma pessoa, inclua `addresses`; `approver` aceita apenas o ID de alguém já
conhecido ou nomeado no mesmo pedido. Passe candidatos em `people` (ou deixe o agente descobrir prestadores por um
service conectado, como `providers`):

```ts
const response = await fetch(
  `${process.env.JARVIX_URL}/v1/tenants/northside-fitness/agents/front-desk/requests`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.JARVIX_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      kind: "OBJECTIVE",
      externalTenantId: "northside-fitness",
      externalAgentId: "front-desk",
      externalRequestId: "storefront-painting",
      goal: "Conseguir três orçamentos para pintar a fachada até sexta-feira",
      onBehalfOf: {
        externalPersonId: "gym-owner",
        name: "Dana Reed",
        addresses: [{ channel: "WHATSAPP", address: "+5511999990199" }],
      },
      approver: { externalPersonId: "gym-owner" },
      capabilitySettings: { negotiation: { limits: "Até R$ 3.000" } },
      deadline: "2027-01-08T18:00:00-03:00",
      resultSchema: {
        type: "object",
        properties: {
          quotes: {
            type: "array",
            items: {
              type: "object",
              properties: {
                provider: { type: "string" },
                price: { type: "number" },
                startDate: { type: "string" },
              },
              required: ["provider", "price"],
            },
          },
        },
        required: ["quotes"],
      },
    }),
  },
);

const { work } = await response.json(); // work[0].workId, work[0].status === "OPEN"
```

A resposta traz `{ work: [...], next: null }`. Reenviar o mesmo `externalRequestId` ao mesmo agente devolve o trabalho
existente sem duplicar. Veja [Pedidos e trabalho](./requests-and-work.md) para mandatos, aprovações, alterações e
cancelamento.

## 5. Verifique e trate o webhook

Instale o `@agentjarvix/sdk` na versão `0.7.0` (`npm install @agentjarvix/sdk@0.7.0`; requer Node.js 26.15.1 ou
superior, módulos ES; outras linguagens podem usar qualquer biblioteca Standard Webhooks). Verifique cada evento sobre o
**corpo bruto da requisição** antes de fazer `JSON.parse`, valide com `ReceivedOutboxEventSchema`, deduplicando por
`notice.id`, e salve o evento **antes** de responder `200`. Aumente o limite padrão de 100 KB do Express (por exemplo
`1mb`), pois uma resposta `413` encerra a entrega sem nova tentativa:

```ts
import { ReceivedOutboxEventSchema } from "@agentjarvix/sdk/contract";
import { verifyWebhook } from "@agentjarvix/sdk/webhook";

const secret = process.env.JARVIX_WEBHOOK_SECRET;
if (!secret) throw new Error("Missing JARVIX_WEBHOOK_SECRET");

// Standard Webhooks: verifique a assinatura sobre o corpo bruto antes de ler o JSON.
app.post(
  "/webhooks/jarvix",
  express.text({ type: "application/json", limit: "1mb" }),
  async (req, res) => {
    const notice = ReceivedOutboxEventSchema.parse(
      verifyWebhook({
        headers: Object.fromEntries(
          Object.entries(req.headers).map(([name, value]) => [name, String(value)]),
        ),
        body: req.body,
        secret,
      }),
    );
    // O mesmo evento pode chegar duas vezes: persista e deduplique por notice.id antes do 200.
    await recordNoticeIfNew(notice);

    switch (notice.event) {
      case "APPROVAL_REQUESTED":
        // notice.externalAgentId indica o agente; notice.payload.approval.waitingFor diz quem dá o OK.
        break;
      case "WORK_CLOSED": {
        // Também chega quando o trabalho falha ou é cancelado.
        const { outcome } = notice.payload.work;
        if (outcome?.result === "RESOLVED") await saveQuotes(notice.workId, outcome.data);
        break;
      }
    }

    res.sendStatus(200);
  },
);
```

## Próximos passos

- [Tenants, agentes e apps](./tenants.md) — conecte apps com chaves próprias e registre Base de Conhecimento, Sites e Ajuda da Equipe.
- [Webhooks](./webhooks.md) — cabeçalhos, agenda de retentativas e histórico de 30 dias de eventos não entregues.
- [MCP](./mcp.md) e [A2A](./a2a.md) — integre cada agente com uma stack de IA existente.
- [Capabilities](./capabilities-overview.md) — ative capabilities do núcleo ou registre as suas.
- [Peça ao Jarvix pelo seu agente de código](./coding-agent-skill.md#peça-ao-jarvix-pelo-seu-agente-de-código) — um
  bloco para o seu `AGENTS.md` ou `CLAUDE.md`, para o seu agente de código abrir pedidos e relatos de bug.
