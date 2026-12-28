---
id: quickstart
title: Guia rápido
description: Crie sua conta, configure sua chave da aplicação, crie um tenant, conecte um canal, envie o primeiro pedido e valide o webhook.
kind: tutorial
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/pt/docs/quickstart/
---

# Guia rápido

Siga estes passos para ir da criação da conta até o primeiro evento assinado `WORK_CLOSED` vindo de
`https://api.agentjarvix.com`.

Se você usa um agente de código (Claude Code, Grok Build / Cursor, Codex ou Lovable), também pode começar pela
[configuração em um prompt](./coding-agent-skill.md).

## 1. Crie sua conta

Crie sua conta em [agentjarvix.com](https://agentjarvix.com/pt/desenvolvedores) para receber as credenciais da sua
aplicação:

- Sua **chave da aplicação** (use-a diretamente como `JARVIX_TOKEN` em `Authorization: Bearer $JARVIX_TOKEN` na API
  REST, no MCP e no A2A). Use a chave apenas em servidores e ferramentas—nunca no código de uma página no navegador.
  Uma chave revogada para de funcionar em até 10 minutos.
- Se preferir acessos curtos, você também pode trocar a chave no endpoint OAuth 2.0 por um token Bearer JWT válido por
  **10 minutos** e renová-lo antes de expirar.
- O segredo de assinatura de webhook (`JARVIX_WEBHOOK_SECRET`, no padrão Standard Webhooks) e a configuração do destino.

Todas as chamadas em `/v1/*` autenticam com `Authorization: Bearer $JARVIX_TOKEN`, restrito apenas aos tenants da sua
aplicação.

## 2. Crie o primeiro tenant

Cada cliente do seu app é um tenant isolado, com seus próprios contatos, conversas, memória e configurações. Ligue a
capability `negotiation` no tenant para que o passo 4 possa enviar `capabilitySettings.negotiation`:

```bash
curl -X POST https://api.agentjarvix.com/v1/tenants \
  -H "Authorization: Bearer $JARVIX_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "externalTenantId": "academia-movimento",
    "name": "Academia Movimento",
    "timeZone": "America/Sao_Paulo",
    "locale": "pt-BR",
    "contactHours": [
      { "weekdays": [1, 2, 3, 4, 5], "start": "08:00", "end": "20:00" },
      { "weekdays": [6], "start": "08:00", "end": "12:00" }
    ],
    "capabilities": {
      "negotiation": { "enabled": true }
    }
  }'
```

Veja [Clientes (tenants)](./tenants.md) para todas as opções, incluindo personalidade, grupos e capabilities.

## 3. Conecte um canal

Conecte o canal do tenant—WhatsApp (oficial ou Web), Telegram, Microsoft Teams, Slack ou Discord—como parte da
configuração do tenant. No WhatsApp Web, pareie o número por QR code ou código de pareamento; no WhatsApp oficial e
nos canais de bot, conecte com as credenciais do canal. Veja [Canais](./channels.md) para detalhes de pareamento e
sessão.

## 4. Mande um objetivo

Envie um pedido com `goal`, `onBehalfOf`, `approver`, `deadline` e o `resultSchema` descrevendo os dados estruturados
que você espera de volta. Na primeira vez em que citar uma pessoa, informe `addresses`; `approver` aceita apenas o ID
de alguém já conhecido ou declarado no mesmo pedido. Como este exemplo não passa `people`, encontrar pintores exige um
service conectado (como `providers`), ou você pode listar os contatos em `people`:

```ts
const response = await fetch(
  "https://api.agentjarvix.com/v1/tenants/academia-movimento/requests",
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.JARVIX_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      kind: "OBJECTIVE",
      externalTenantId: "academia-movimento",
      externalRequestId: "pintura-fachada",
      goal: "Conseguir três orçamentos para pintar a fachada até sexta",
      onBehalfOf: {
        externalPersonId: "dono-academia",
        name: "Carla Mendes",
        addresses: [{ channel: "WHATSAPP", address: "+5545900000001" }],
      },
      approver: { externalPersonId: "dono-academia" },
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

O corpo da resposta é `{ work: [...], next: null }`. Reenviar o mesmo `externalRequestId` devolve o mesmo trabalho sem
duplicar. Veja [Pedidos e trabalho](./requests-and-work.md) para mandato, aprovações, alterações e cancelamento.

## 5. Verifique e processe o webhook

Instale o SDK com `npm install @agentjarvix/sdk` (exige Node.js 26.15.1 ou superior, ES modules; outros runtimes
podem usar qualquer biblioteca Standard Webhooks). Valide todo aviso recebido usando o **corpo cru da requisição**
antes de ler o JSON, faça parse com `ReceivedOutboxEventSchema`, ignore duplicatas por `notice.id` e salve o evento
**antes** de responder `200`. Aumente o limite padrão de 100 KB do Express (por exemplo `1mb`), pois uma resposta `413`
é tratada como erro definitivo sem nova tentativa:

```ts
import { ReceivedOutboxEventSchema } from "@agentjarvix/sdk/contract";
import { verifyWebhook } from "@agentjarvix/sdk/webhook";

const secret = process.env.JARVIX_WEBHOOK_SECRET;
if (!secret) throw new Error("Missing JARVIX_WEBHOOK_SECRET");

// Standard Webhooks: verifique a assinatura com o corpo cru, antes de ler o JSON.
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
    // O mesmo aviso pode chegar duas vezes: salve e deduplice por notice.id antes de responder 200.
    await recordNoticeIfNew(notice);

    switch (notice.event) {
      case "APPROVAL_REQUESTED":
        // notice.payload.approval.waitingFor diz de quem o Jarvix espera o OK.
        break;
      case "WORK_CLOSED": {
        // Chega também quando o trabalho falha ou é cancelado.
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

- [Webhooks](./webhooks.md) — cabeçalhos, novas tentativas e histórico de 30 dias.
- [MCP](./mcp.md) e [A2A](./a2a.md) — integre o Jarvix a um agente de IA que você já tem.
- [Capabilities](./capabilities-overview.md) — ligue capabilities do núcleo ou registre a sua.
- [Peça ao Jarvix pelo seu agente de código](./coding-agent-skill.md#peça-ao-jarvix-pelo-seu-agente-de-código) — um
  bloco para o seu `AGENTS.md` ou `CLAUDE.md`, para o seu agente de código abrir pedidos e relatos de bug.
