---
id: webhooks
title: Webhooks
description: Receba avisos assinados no padrão Standard Webhooks (WORK_CLOSED, APPROVAL_REQUESTED), valide assinaturas e busque eventos perdidos.
kind: guide
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/pt/docs/webhooks/
---

# Webhooks

O Jarvix entrega avisos assinados no endpoint de webhook do seu aplicativo usando o padrão aberto **Standard Webhooks**.
Eventos de um mesmo trabalho chegam em ordem, são reenviados automaticamente se seu servidor cair e eventos não
entregues ficam disponíveis para consulta por 30 dias.

## Exemplo de payload `WORK_CLOSED`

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
            { "provider": "Pinturas Silva", "price": 2400, "startDate": "2027-01-04" },
            { "provider": "Cor & Forma", "price": 2850, "startDate": "2027-01-06" },
            { "provider": "Fachada Nova", "price": 2990, "startDate": "2027-01-11" }
          ]
        }
      }
    }
  }
}
```

Todo envelope de evento também inclui `id` (UUIDv7), `externalTenantId`, `externalRequestId` (`null` quando o trabalho
começou no chat ou em eventos do tenant), `sequence` (crescente dentro do trabalho; `null` em eventos do tenant) e
`createdAt` (instante UTC em formato ISO).

## Verificar assinaturas com `@agentjarvix/sdk/webhook`

Instale o SDK com `npm install @agentjarvix/sdk` (exige Node.js 26.15.1 ou superior, ES modules). Verifique sempre a
assinatura com o **corpo cru da requisição** antes de ler o JSON e faça o parse da carga verificada com
`ReceivedOutboxEventSchema`. `verifyWebhook` lança `WebhookRefused` para cargas adulteradas e entregas com mais de
cinco minutos. Em outras linguagens ou runtimes, use qualquer biblioteca Standard Webhooks ou valide o HMAC-SHA256
diretamente sobre `webhook-id + "." + webhook-timestamp + "." + rawBody` usando o segredo decodificado de base64 (sem o
prefixo `whsec_`). Salve o evento **antes** de responder `200` e aumente o limite padrão de 100 KB do Express (por
exemplo `1mb`), pois uma resposta `413` é tratada como erro definitivo sem nova tentativa.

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

## Cabeçalhos e rotação de segredos

Cada tentativa inclui três cabeçalhos Standard Webhooks:

- `webhook-id` — o `id` do evento, igual em todas as tentativas.
- `webhook-timestamp` — timestamp Unix em segundos da tentativa atual.
- `webhook-signature` — uma ou mais assinaturas separadas por espaço (duas durante rotação de segredo).

Os segredos têm de 24 a 64 bytes em base64, com ou sem o prefixo `whsec_`.

## Ordem, novas tentativas e eventos não entregues

- **Ordem:** Eventos do mesmo `workId` trazem `sequence` crescente e chegam em ordem. Saltos em `sequence` podem ocorrer
  quando uma pessoa é apagada (os eventos sobre ela são removidos). Eventos do tenant (como `PERSON_ERASED`) têm
  `sequence: null` e nunca seguram eventos de trabalho.
- **Regras de entrega e novas tentativas:** A URL de webhook precisa ser HTTPS pública, redirecionamentos não são
  seguidos, cada tentativa tem timeout de **15 segundos** e apenas `2xx` conta como entregue. Qualquer `4xx` diferente
  de `408` ou `429` é **definitivo**, sem nova tentativa (o evento continua disponível em `GET /events`). Em falhas
  elegíveis (`5xx`, `408`, `429` ou timeout), o Jarvix faz **8 tentativas em cerca de 28 horas**: imediata, e depois em
  `5 s`, `5 min`, `30 min`, `2 h`, `5 h`, `10 h` e `10 h`.
- **Idempotência:** Como a entrega é ao menos uma vez, o mesmo evento pode chegar duas vezes. Salve e deduplice por
  `notice.id` antes de responder `200`.
- **Consulta de eventos não entregues:** `GET /v1/tenants/{externalTenantId}/events` (filtros opcionais `workId` e
  cursor `after`) retorna **apenas eventos que não foram entregues**, mantidos por até **30 dias** (ou pelo
  `retentionDays` do tenant, se menor). Eventos já entregues não aparecem nesse endpoint.

## Próximos passos

- Consulte todos os 17 tipos de eventos na [Referência de eventos](./events-reference.md).
- Veja como usar [MCP](./mcp.md) ou [A2A](./a2a.md) junto com os webhooks.
