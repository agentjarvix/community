---
id: webhooks
title: Webhooks
description: Receba eventos assinados Standard Webhooks como WORK_CLOSED e APPROVAL_REQUESTED, verifique assinaturas e busque eventos pendentes.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/pt/docs/webhooks/
---

# Webhooks

O Jarvix entrega avisos assinados no endpoint de webhook da sua plataforma ou app conectado no formato aberto **Standard
Webhooks**. Eventos de trabalho chegam em ordem dentro de cada trabalho, têm novas tentativas automáticas quando seu
servidor está indisponível, e os eventos não entregues ficam disponíveis para consulta por até 30 dias.

## Exemplo de payload `WORK_CLOSED`

```json
{
  "id": "019420a0-4e18-7a21-8c34-9b1f0d2e3c45",
  "event": "WORK_CLOSED",
  "externalTenantId": "northside-fitness",
  "externalAgentId": "front-desk",
  "workId": "0193f1a2-7c4e-7b1d-9a5e-3f2b8c6d4e10",
  "externalRequestId": "storefront-painting",
  "sequence": 4,
  "createdAt": "2027-01-01T14:20:00.000Z",
  "payload": {
    "forWhom": {
      "person": { "externalPersonId": "gym-owner" }
    },
    "work": {
      "workId": "0193f1a2-7c4e-7b1d-9a5e-3f2b8c6d4e10",
      "externalRequestId": "storefront-painting",
      "kind": "OBJECTIVE",
      "status": "CLOSED",
      "waitingFor": null,
      "goal": "Conseguir três orçamentos para pintar a fachada até sexta-feira",
      "mergedIntoWorkId": null,
      "participants": [],
      "approvals": [],
      "outcome": {
        "result": "RESOLVED",
        "summary": "Três orçamentos de pintura coletados.",
        "evidence": "PARTICIPANT_CONFIRMATION",
        "data": {
          "quotes": [
            { "provider": "Brightline Painting", "price": 2400, "startDate": "2027-01-04" },
            { "provider": "Hudson Coatings", "price": 2850, "startDate": "2027-01-06" },
            { "provider": "Main Street Painters", "price": 2990, "startDate": "2027-01-11" }
          ]
        }
      }
    }
  }
}
```

Todo envelope traz `id` (UUIDv7), `externalTenantId`, `externalAgentId` (presente em todo evento de trabalho e de
agente; ausente apenas em `APP_TRIED`), `workId` (UUIDv7 nos eventos de trabalho; `null` nos demais),
`externalRequestId` (`null` quando iniciado no chat ou fora de trabalho), `sequence` (inteiro crescente por trabalho;
`null` fora de trabalho) e `createdAt` (timestamp ISO em UTC).

Um app conectado recebe avisos dos trabalhos que ele mesmo pediu nos agentes liberados—e, quando sua permissão tem
`receivesUnrequested: true`, também dos trabalhos e perguntas iniciados no chat sem pedido de app. A plataforma recebe
os avisos dos agentes dos seus tenants.

## Verificar assinaturas com `@agentjarvix/sdk/webhook`

Instale o `@agentjarvix/sdk` (`npm install @agentjarvix/sdk@0.5.0`, Node.js 26.15.1 ou superior, módulos ES). Sempre
verifique a assinatura sobre o **corpo bruto da requisição** antes de ler o JSON e valide o payload com
`ReceivedOutboxEventSchema`. `verifyWebhook` lança `WebhookRefused` em payloads adulterados ou entregas com mais de
cinco minutos. Em outras linguagens, use qualquer biblioteca Standard Webhooks ou valide HMAC-SHA256 sobre
`webhook-id + "." + webhook-timestamp + "." + rawBody` com o segredo decodificado em base64 (sem o prefixo `whsec_`).
Salve o evento **antes** de responder `200` e aumente o limite padrão de 100 KB do Express (por exemplo `1mb`), pois
`413` encerra a entrega sem nova tentativa.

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

## Cabeçalhos e rotação de segredo

Toda entrega traz os três cabeçalhos Standard Webhooks:

- `webhook-id` — o `id` do evento, idêntico em todas as tentativas.
- `webhook-timestamp` — timestamp Unix em segundos desta tentativa.
- `webhook-signature` — uma ou mais assinaturas separadas por espaço (duas durante a rotação do segredo de um app
  conectado via `POST /v1/tenants/{externalTenantId}/apps/{appId}/webhook-secret/replace` com `daysTogether`: `1`, `7`
  ou `30`).

Os segredos têm de 24 a 64 bytes em base64, com ou sem o prefixo `whsec_`.

## Ordem, retentativas e eventos não entregues

- **Ordem:** Eventos do mesmo `workId` trazem `sequence` crescente e chegam em ordem. Podem surgir saltos em `sequence`
  quando uma pessoa é apagada (os eventos sobre ela são removidos). Eventos de agente e de app (como `PERSON_ERASED` ou
  `APP_TRIED`) trazem `sequence: null` e nunca bloqueiam eventos de trabalho.
- **Regras de entrega e retentativas:** A URL precisa ser HTTPS pública, redirecionamentos não são seguidos, cada
  tentativa expira em **15 segundos** e apenas `2xx` conta como entregue. Respostas `4xx` diferentes de `408` e `429`
  são **finais** sem nova tentativa (o evento continua disponível em `GET .../events`). Em falhas retentáveis (`5xx`,
  `408`, `429` ou timeout), o Jarvix faz **8 tentativas ao longo de cerca de 28 horas**: imediata, depois após `5 s`,
  `5 min`, `30 min`, `2 h`, `5 h`, `10 h` e `10 h`.
- **Idempotência:** Na entrega pelo menos uma vez, o mesmo evento pode chegar duas vezes. Persista e deduplique por
  `notice.id` antes de responder `200`.
- **Busca de eventos não entregues:** `GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/events` (`workId` e
  cursor `after` opcionais; também usado quando o app define `webhookUrl: null` para buscar seus avisos) retorna
  **apenas eventos que não foram entregues**, guardados por até **30 dias** (ou pelo `retentionDays` do agente, se
  menor). A plataforma também pode testar o webhook de um app conectado (`POST .../apps/{appId}/try`), consultar os
  avisos recentes sem texto de conversa (`GET .../apps/{appId}/notices`) e reenviar falhas
  (`POST .../apps/{appId}/notices/retry`).

## Próximos passos

- Consulte todos os 23 tipos de evento e seus payloads na [Referência de eventos](./events-reference.md).
- Conecte via [MCP](./mcp.md) ou [A2A](./a2a.md) para combinar webhooks com protocolos de agentes.
