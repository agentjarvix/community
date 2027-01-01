---
id: requests-and-work
title: Pedidos e trabalho
description: Envie objetivos, conversas, fatos e mensagens a um agente; configure mandatos, aprovações, schemas de resultado, mudanças e cancelamentos.
kind: guide
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/pt/docs/requests-and-work/
---

# Pedidos e trabalho

Um **pedido** (`Request`) é o que sua plataforma ou app conectado envia a um agente no Jarvix. **Trabalho** (`Work`) é o
que esse agente faz para cumprir o pedido—conversando com pessoas nos canais, aguardando respostas, consultando a equipe
ou o app quando necessário, pedindo aprovações e devolvendo um resultado estruturado com evidência.

Todo trabalho tem apenas dois estados: `OPEN` e `CLOSED`. Enquanto `status` é `OPEN`, `waitingFor` informa o que está
sendo aguardado (`REQUESTER`, `EXTERNAL`, `INTERVENTION`, `TEAM` ou `null`).

## Quatro tipos de pedido

- **`OBJECTIVE`** — entrega uma meta ao agente (por exemplo, coletar três orçamentos ou reagendar consultas). Exige
  `goal`.
- **`CONVERSATION`** — pede que o agente conduza uma única conversa focada com uma pessoa. Exige `goal`.
- **`FACT`** — informa um evento de domínio (por exemplo, uma fatura vencida) para que uma capability ativa que acorda
  em `APP_FACT` reaja. Exige `fact`.
- **`MESSAGE`** — envia um texto palavra por palavra, uma única vez, para uma `person` no privado ou para um `groupId`,
  com `texts` de 1 a 10 idiomas (escolhido pelo idioma da conversa ou pelo padrão do agente). Não abre trabalho
  (`work: []`) e continua saindo mesmo quando `workEnabled` está `false` no agente.

## Enviar um objetivo

Envie `POST $JARVIX_URL/v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests`. Reenviar o mesmo
`externalRequestId` ao mesmo agente é idempotente e retorna `200 OK` com o trabalho existente sem duplicar
(`201 Created` no primeiro envio). Certifique-se de que qualquer capability citada em `capabilitySettings` (como
`negotiation` abaixo) esteja ativa no agente. Na primeira vez em que citar uma pessoa, inclua `addresses`; `approver`
aceita apenas o ID de alguém já conhecido ou nomeado no mesmo pedido. Passe contatos candidatos em `people` (ou deixe o
agente descobrir prestadores por um service conectado como `providers`):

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

O corpo de resposta é `{ work: [...], next: null }` (pedidos `FACT` e `MESSAGE` retornam `work: []`). `PATCH` e `cancel`
devolvem o mesmo formato `{ work: [...], next: null }`.

## Conversar com várias pessoas

Conversar com várias pessoas por um mesmo objetivo já vem embutido no Jarvix Runtime—não é uma capability a ativar.
Passe candidatos em `people` (ou deixe o agente encontrá-los via um service); o runtime fala com até
`maximumActiveContacts` ao mesmo tempo (padrão `3` no agente), pula números sem conta no canal, mantém cada proposta
separada com sua mensagem como evidência e avisa com educação os demais contatos quando uma opção é escolhida.

## Atualizações, respostas tardias e mensagens citadas

- **Avisos só quando valem a pena:** O Jarvix envia atualizações de andamento apenas quando a pessoa pode decidir ou
  agir agora com a novidade, ou quando muda o que foi combinado esperar—agrupando passos menores na próxima mensagem em
  vez de mandar avisos barulhentos. Respostas ao que a pessoa escreveu, pedidos de aprovação, urgências, lembretes
  pedidos e o desfecho do trabalho saem na hora. Um primeiro preço aguarda a proposta completa (dentro da espera normal
  do trabalho).
- **Respostas depois que o trabalho fechou:** Quando um participante responde após o encerramento do trabalho, o Jarvix
  informa ao seu app para quem era o trabalho e para onde vão as atualizações—o grupo ou a pessoa no privado—para que a
  resposta tardia chegue ao lugar certo (caindo para o privado de quem pediu se o Jarvix não puder mais escrever no
  grupo).
- **Mensagens citadas identificam o pedido:** Quando alguém responde citando uma mensagem enviada pelo Jarvix em um
  pedido—como responder "feito" em um entre vários lembretes parecidos—o Jarvix sabe exatamente de qual pedido veio
  aquela mensagem sem precisar adivinhar nem perguntar qual era.

## Grupos e arquivos em um pedido

- **Escrever em grupos (`groups` e `answersBelongTo`):** Passe até 20 itens em `groups`, cada um com `{ groupId, text }`.
  O trabalho pode escrever nesses grupos, e toda mensagem enviada ao grupo é redigida **apenas a partir desse `text`**—o
  restante do pedido permanece privado. Em pedidos `OBJECTIVE` e `CONVERSATION`, o campo opcional
  `answersBelongTo: { groupId }` guarda a resposta privada de um membro ao que o pedido perguntou na memória daquele
  grupo, e não na memória pessoal dele.
- **Enviar arquivos (`files`):** Envie o arquivo antes com
  `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/files?fileName=...` (bytes brutos no corpo e MIME type
  em `Content-Type`), que retorna `201 Created` com `{ fileId, contentType, byteSize, fileName? }`. Referencie os
  arquivos em `files: [{ fileId, caption? }]` no pedido (até 20 arquivos). O Runtime envia arquivos de pedidos **apenas
  em conversas privadas, nunca em grupos**.

## Mandato e aprovações

Todo trabalho carrega um **mandato** formado pelo pedido e pelas aprovações recebidas:

- `onBehalfOf` indica para quem o trabalho é feito (quando omitido, o trabalho é do próprio app). Quando uma pessoa pede
  ao agente para falar com outra, a opção `speaksFor` do agente (`BUSINESS`, padrão, ou `REQUESTER`) define se o agente
  escreve em nome do negócio—preservando telefone e nome completo de quem pediu—ou em nome de quem solicitou.
- Conversar é sempre livre. Cada item em `actions` declara `approval: "FREE"` ou `approval: "REQUIRED"` (padrão). Um
  agente pode exigir mais aprovações via `approvalRequirements`, nunca menos.
- **Quem aprova:** O Jarvix resolve o aprovador nesta ordem: (1) `approver` da ação, (2) `approvalRequirements` do
  agente, (3) `approver` do pedido e (4) `onBehalfOf`. Se nenhum estiver definido, emite `APPROVAL_REQUESTED` com
  `waitingFor: null` e aguarda chamada em
  `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/{workId}/approvals/{approvalId}/approver`.
- Se `approvalEnabled` for `false` no agente, ações que exigem aprovação aguardam e **nunca são executadas** sem um OK.
- Uma aprovação vale para uma oferta exata (ou para uma página, valores e botão exatos em um site). Se preço, condições
  ou campos mudarem, o Jarvix pede novo OK. Limites pré-aprovados (como `"Até R$ 3.000"`) só fecham sozinhos quando a
  capability [Negotiation](./capabilities-catalog.md#negotiation) está ativa.
- Quem deu um OK pode retirá-lo (`WITHDRAWN`) antes da execução da ação.

## Horários de contato e urgência

Por padrão (`validOutsideHours: false`), o agente só inicia contato ativo dentro do seu `contactHours`. Definir
`validOutsideHours: true` só é aceito quando `urgency` é `HIGH` ou `EMERGENCY`.

## Alterar, cancelar e encerrar trabalho

- **Alterar em andamento:**
  `PATCH /v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests/{externalRequestId}` atualiza campos como
  `goal`, `people`, `groups`, `files`, `approver`, `deadline`, `appAnswerMinutes`, `capabilitySettings` ou
  `resultSchema`.
- **Cancelar:** `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/requests/{externalRequestId}/cancel`
  encerra o trabalho como `CANCELLED` e avisa quem já foi contatado de que não é mais necessário. Envie sempre um corpo
  JSON—mesmo `{}`—com `Content-Type: application/json` (`reason` é opcional); sem corpo a chamada retorna `400`.
- **Confirmação do app:** Defina `needsAppConfirmation: true` se o seu app precisar confirmar a conclusão antes do
  fechamento. O Jarvix emite `CONFIRMATION_REQUESTED` e o app responde em
  `POST /v1/tenants/{externalTenantId}/agents/{externalAgentId}/work/{workId}/confirm`.
- **Resultado estruturado:** Ao fechar, `WORK_CLOSED` entrega `outcome.result` (`RESOLVED`, `FAILED` ou `CANCELLED`),
  `outcome.summary`, `outcome.data` (seguindo `resultSchema`, inclusive dados parciais em caso de falha),
  `outcome.failureReason` (em `FAILED`) e `outcome.evidence` (`REQUESTER_CONFIRMATION`, `PARTICIPANT_CONFIRMATION` ou
  `OBSERVED_RESULT`).

## Próximos passos

- Trate `WORK_CLOSED` e `APPROVAL_REQUESTED` em [Webhooks](./webhooks.md).
- Consulte todas as rotas de pedidos e trabalho na [Referência da API](./api-reference.md).
