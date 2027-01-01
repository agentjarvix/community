---
id: events-reference
title: Referência de eventos
description: Catálogo completo dos 23 eventos de webhook do Jarvix Runtime em @agentjarvix/sdk 0.5.0, envelopes, campos e cabeçalhos.
kind: reference
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/pt/docs/events-reference/
---

# Referência de eventos

Todo aviso entregue pelo Jarvix Runtime—ou buscado como evento não entregue em
`GET /v1/tenants/{externalTenantId}/agents/{externalAgentId}/events`—segue `OutboxEventSchema` de
`@agentjarvix/sdk/contract` (`0.5.0`).

## Envelope comum e cabeçalhos

Cabeçalhos de entrega (Standard Webhooks): `webhook-id`, `webhook-timestamp` e `webhook-signature`. Veja
[Webhooks](./webhooks.md) para verificação com `verifyWebhook` e a agenda de 8 tentativas (~28 horas).

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `id` | `string` (UUIDv7) | ID único do evento. Use-o para deduplicar retentativas. |
| `event` | `string` | Nome do evento nas tabelas abaixo. |
| `externalTenantId` | `string` | Identificador do tenant. |
| `externalAgentId` | `string \| undefined` | Identificador do agente em todo evento de trabalho e de agente; omitido apenas em `APP_TRIED`. |
| `workId` | `string \| null` | UUIDv7 do trabalho nos eventos de trabalho; `null` nos eventos de agente e de app. |
| `externalRequestId` | `string \| null` | ID do pedido quando iniciado por um app; `null` se iniciado no chat ou fora de trabalho. |
| `sequence` | `number \| null` | Inteiro positivo crescente dentro do trabalho (podem ocorrer saltos após exclusão de pessoa); `null` fora de trabalho. |
| `createdAt` | `string` (ISO UTC) | Instante de criação do evento. |
| `payload` | `object` | Conteúdo específico do evento. |

Use `ReceivedOutboxEventSchema` de `@agentjarvix/sdk/contract` para ler eventos de forma compatível com versões mais
novas: eventos criados em um Runtime mais recente chegam como `event: "UNKNOWN"` com o nome original em `unknownEvent`,
sem lançar erro.

## Eventos de trabalho

Eventos de trabalho trazem `externalAgentId` e `workId`, e são ordenados por `sequence` dentro de cada `workId`.

| Evento | Quando dispara | Campos do payload |
| --- | --- | --- |
| `WORK_STARTED` | Um novo trabalho é aberto (por pedido ou conversa). | `work`, `forWhom`, `originReference?` (vindo de ferramenta do app no mesmo turno) |
| `QUESTION_ASKED` | Falta uma regra ou dado do negócio e o Runtime pergunta ao app. Responda até `answerBy` ou o Runtime pergunta à equipe do tenant. | `questionId`, `question`, `answerBy` |
| `APPROVAL_REQUESTED` | Um OK passa a aguardar decisão, ou muda a pessoa de quem ele depende. | `forWhom`, `approval` (com `approvalId` e `waitingFor`) |
| `CONFIRMATION_REQUESTED` | O trabalho chegou a um resultado proposto e `needsAppConfirmation` é `true`. | `outcome` (`ProposedOutcome`) |
| `DEADLINE_PASSED` | O `deadline` do pedido passou; o trabalho segue até o limite de follow-up sem assumir compromisso sem novo OK. | `deadline` |
| `PERSON_UNREACHABLE` | Um participante não pôde ser alcançado no canal. | `person` |
| `CONTACT_REFUSED` | Um participante recusou contato para este trabalho. | `person` |
| `SEND_UNCERTAIN` | O envio ao canal expirou sem confirmação externa de entrega. | `messageId`, `person` (`null` em grupo) |
| `PARTICIPANT_CHANGED` | O participante responde pela primeira vez, responde a um aviso (`CONFIRMED`/`CANNOT`), fica retido para o dia seguinte (`nextAttemptAt`), é escolhido (`chosen`) ou recebe desfecho (`CLOSED`/`WRONG_NUMBER`/`REFUSED`). | `forWhom`, `participant` |
| `WORK_CLOSED` | O trabalho termina (`RESOLVED`, `FAILED` ou `CANCELLED`) ou é fundido em outro. | `work` (com `outcome`), `forWhom` |
| `WORK_REOPENED` | Um trabalho fechado é reaberto porque o problema voltou. | `reason`, `forWhom` |
| `MESSAGE_AFTER_CLOSE` | Um participante envia mensagem depois que o trabalho já foi encerrado. | `message`, `requester?`, `updatesGoTo?` |

## Eventos de agente e de app

Eventos fora de trabalho trazem `workId: null`, `externalRequestId: null` e `sequence: null`, e nunca seguram a fila de
eventos de trabalho.

| Evento | Quando dispara | Campos do payload |
| --- | --- | --- |
| `PERSON_ERASED` | Uma pessoa e todos os dados dela foram apagados do agente. | `personId`, `externalPersonId`, `erasedAt` |
| `TALKED_WITH` | Opcional no registro da plataforma (`AppNoticeSchema`): alguém conversou com uma pessoa ou em um grupo. Nunca traz o texto dito. | `talked`, `forPerson`, `groupId` |
| `CONTACT_CHECKED` | Opcional no registro da plataforma (`AppNoticeSchema`): verificação no canal confirmou `REGISTERED` ou `UNREGISTERED`. | `person`, `address` (E.164), `result` |
| `DO_NOT_CONTACT` | A pessoa pediu para não receber mensagens. O Runtime passa a responder apenas quando ela escrever primeiro, até que autorize novamente. | `person` |
| `ADDRESS_PROVEN` | Resposta a `POST .../people/prove-address` após confirmação do código. Nada mudou ainda—chame `POST .../people/identify` para vincular o endereço (enquanto `openWorkIds` não estiver vazio, o endereço não muda). | `person`, `address`, `currentPerson`, `openWorkIds` |
| `CONVERSATION_WITH_TEAM` | A equipe do tenant assumiu a conversa (`TEAM_TYPED`) ou o Human Handover a transferiu (`HANDOVER`). | `conversationId`, `withWhom`, `cause`, `summary?` |
| `CONVERSATION_BACK` | O Runtime voltou a responder na conversa devolvida por `APP` ou `TEAM_MESSAGE`. | `conversationId`, `cause` |
| `GROUP_MEMBER_JOINED` | Opcional no registro da plataforma (`AppNoticeSchema`): enviado uma vez para cada pessoa que entra em um grupo ativo (`OBSERVE` ou `PARTICIPATE`) escrevendo nele, nunca para quem o app adicionou. | `groupId`, `groupName`, `person`, `participation`, `sourceMessageId`, `firstMember`, `newPerson`, `talkedInPrivate`, `personalAccount` |
| `NUMBER_STOPPED` | Opcional no registro da plataforma (`AppNoticeSchema`): o número de WhatsApp do agente parou de atender (`UNLINKED` no celular ou `GAVE_UP` após horas tentando reconectar; nunca enviado em quedas temporárias ou desconexão pela API). | `reason` (`UNLINKED` \| `GAVE_UP`) |
| `GROUP_QUIET` | Resposta única a `POST .../groups/{groupId}/quiet-notice` quando ninguém escreve no grupo por `afterSeconds`. | `groupId` |
| `APP_TRIED` | Evento único de teste disparado por `POST /v1/tenants/{externalTenantId}/apps/{appId}/try` (traz `externalTenantId`, sem `externalAgentId`). | `{}` |

## Próximos passos

- Aprenda a verificar assinaturas e deduplicar entregas em [Webhooks](./webhooks.md).
- Veja as rotas que respondem a `QUESTION_ASKED`, `APPROVAL_REQUESTED` e `CONFIRMATION_REQUESTED` na
  [Referência da API](./api-reference.md).
