---
id: requests-and-work
title: Pedidos e trabalho
description: Envie objetivos, conversas e fatos; configure mandato, aprovações, schema de resultado, alterações e cancelamentos.
kind: guide
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/pt/docs/requests-and-work/
---

# Pedidos e trabalho

Um **pedido** é o que seu aplicativo envia ao Jarvix. Um **trabalho** é o que o Jarvix faz para cumprir esse pedido—
conversar com pessoas nos canais, aguardar respostas, pedir OK e devolver o resultado estruturado com evidência.

Um trabalho tem apenas dois estados: `OPEN` e `CLOSED`. Enquanto `status` é `OPEN`, `waitingFor` informa o que ele
aguarda (`REQUESTER`, `EXTERNAL`, `INTERVENTION` ou `null`).

## Quatro tipos de pedido

- **`OBJECTIVE`** — entrega ao Jarvix um objetivo completo (por exemplo, conseguir três orçamentos ou confirmar
  consultas). Exige `goal`.
- **`CONVERSATION`** — pede ao Jarvix uma conversa única e objetiva com uma pessoa. Exige `goal`.
- **`FACT`** — informa um fato do domínio (por exemplo, uma mensalidade vencida) para que uma capability ligada que
  acorda com `APPLICATION_FACT` reaja a ele. Exige `fact`.
- **`MESSAGE`** — envia um texto palavra por palavra, uma vez, para uma `person` no privado ou para um `groupId`, com
  `texts` em 1 a 10 idiomas (escolhido pelo idioma da conversa, ou o padrão do tenant). Não abre trabalho (`work: []`).

## Mandar um objetivo

Envie `POST https://api.agentjarvix.com/v1/tenants/{externalTenantId}/requests`. Reenviar o mesmo `externalRequestId`
é idempotente e retorna `200 OK` com o trabalho existente sem duplicar (`201 Created` na primeira chamada). Qualquer
capability referenciada em `capabilitySettings` (como `negotiation` abaixo) precisa estar ligada no tenant. Na primeira
vez em que citar uma pessoa, informe `addresses`; `approver` aceita apenas o ID de alguém já conhecido ou declarado no
mesmo pedido. Como este exemplo não passa `people`, encontrar pintores exige um service conectado (como `providers`),
ou você pode informar os contatos em `people`:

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

O corpo da resposta é `{ work: [...], next: null }` (pedidos `FACT` e `MESSAGE` começam com `work: []`). `PATCH` e `cancel`
respondem com o mesmo formato `{ work: [...], next: null }`.

## Conversar com várias pessoas

Falar com várias pessoas por um mesmo objetivo faz parte do núcleo do Jarvix Runtime—não é uma capability para ligar.
Informe os contatos em `people` (ou deixe o Jarvix buscá-los por um service); o runtime fala com até
`maximumActiveContacts` pessoas ao mesmo tempo (padrão `3` no tenant), pula números sem registro, guarda cada oferta
separada com a mensagem como evidência e avisa com educação os demais contatos quando uma opção é escolhida.

## Atualizações, respostas tardias e mensagens citadas

- **Atualizações só quando valem a pena:** O Jarvix envia novidades do andamento apenas quando a pessoa pode decidir ou
  agir agora, ou quando algo muda o que foi combinado esperar—juntando passos intermediários na próxima mensagem em vez
  de mandar avisos em excesso. A resposta ao que a pessoa escreveu, um pedido de OK, algo urgente, um lembrete pedido e
  o encerramento do trabalho sempre vão na hora. Um primeiro preço aguarda a oferta completa (dentro da espera normal do
  trabalho).
- **Resposta tardia após o encerramento:** Quando um participante responde depois que o trabalho já fechou, o Jarvix
  informa à aplicação para quem o trabalho foi feito e para onde vão as atualizações—o grupo de origem ou a pessoa no
  privado—para que a resposta chegue ao lugar certo (caindo no privado de quem pediu se o Jarvix não puder mais
  escrever naquele grupo).
- **Mensagem citada identifica o pedido:** Quando uma pessoa responde citando uma mensagem que o Jarvix enviou por um
  pedido—por exemplo respondendo "feito" em cima de um entre vários lembretes parecidos—o Jarvix sabe exatamente de
  qual pedido aquela mensagem veio, sem precisar adivinhar ou perguntar qual é.

## Grupos e arquivos em um pedido

- **Escrever em grupos (`groups`):** Informe até 20 entradas em `groups`, cada uma com `{ groupId, text }`. O trabalho
  pode escrever nesses grupos, e qualquer mensagem enviada a um grupo é escrita **apenas a partir desse `text`**—o
  restante do pedido permanece privado.
- **Enviar arquivos (`files`):** Suba o arquivo primeiro com `POST /v1/tenants/{externalTenantId}/files?fileName=...`
  (bytes crus no corpo e o tipo MIME em `Content-Type`), que retorna `201 Created` com
  `{ fileId, contentType, byteSize, fileName? }`. Referencie os arquivos enviados em `files: [{ fileId, caption? }]` no
  pedido (até 20 arquivos). O Runtime envia arquivos de pedido **apenas em conversas privadas, nunca em grupos**.

## Mandato e aprovações

Todo trabalho tem um **mandato**, formado pelo pedido e seus OKs:

- `onBehalfOf` diz em nome de quem o Jarvix fala (quando omitido, o trabalho é em nome do tenant). O Jarvix nunca
  representa o outro lado.
- Conversar é sempre livre. Cada item em `actions` declara `approval: "FREE"` ou `approval: "REQUIRED"` (padrão). O
  tenant pode exigir mais aprovações via `approvalRequirements`, nunca menos.
- **Quem dá o OK:** o Jarvix resolve quem aprova nesta ordem: (1) o `approver` da ação, (2) as `approvalRequirements`
  do tenant, (3) o `approver` do pedido e (4) `onBehalfOf`. Sem nenhum deles, emite `APPROVAL_REQUESTED` com
  `waitingFor: null` e espera o app chamar
  `POST /v1/tenants/{externalTenantId}/work/{workId}/approvals/{approvalId}/approver`.
- Se `approvalEnabled` for `false` no tenant, ações que exigem OK **nunca são executadas**—elas não rodam sem
  aprovação.
- Um OK vale apenas para aquela oferta exata. Se preço ou condição mudar, o Jarvix pede novo OK. Limites prévios (como
  `"Até R$ 3.000"`) só fecham sem nova pergunta quando a capability [Negotiation](./capabilities-catalog.md#negotiation)
  está ligada.
- Quem deu o OK pode revogá-lo (`WITHDRAWN`) enquanto a ação ainda não foi executada.

## Horários de contato e urgência

Por padrão (`validOutsideHours: false`), o Jarvix só inicia contato dentro das `contactHours` do tenant. Usar
`validOutsideHours: true` só é aceito quando `urgency` é `HIGH` ou `EMERGENCY`.

## Alterar, cancelar e encerrar o trabalho

- **Alterar em andamento:** `PATCH /v1/tenants/{externalTenantId}/requests/{externalRequestId}` atualiza campos como
  `goal`, `people`, `groups`, `files`, `approver`, `deadline`, `capabilitySettings` ou `resultSchema`.
- **Cancelar:** `POST /v1/tenants/{externalTenantId}/requests/{externalRequestId}/cancel` encerra o trabalho como
  `CANCELLED` e envia uma mensagem curta a quem já foi contatado avisando que não é mais necessário. Envie sempre um
  corpo JSON—mesmo `{}`—com `Content-Type: application/json` (`reason` é opcional); sem corpo retorna `400`.
- **Confirmação do app:** Defina `needsApplicationConfirmation: true` se seu app quiser confirmar a conclusão antes do
  encerramento. O Jarvix envia `CONFIRMATION_REQUESTED` e seu app responde em
  `POST /v1/tenants/{externalTenantId}/work/{workId}/confirm`.
- **Resultado estruturado:** Ao fechar, `WORK_CLOSED` entrega `outcome.result` (`RESOLVED`, `FAILED` ou `CANCELLED`),
  `outcome.summary`, `outcome.data` (no formato do `resultSchema`, inclusive dados parciais em falha),
  `outcome.failureReason` (em `FAILED`) e `outcome.evidence` (`REQUESTER_CONFIRMATION`, `PARTICIPANT_CONFIRMATION` ou
  `OBSERVED_RESULT`).

## Próximos passos

- Processe `WORK_CLOSED` e `APPROVAL_REQUESTED` em [Webhooks](./webhooks.md).
- Veja todos os endpoints de pedidos e trabalhos na [Referência da API](./api-reference.md).
