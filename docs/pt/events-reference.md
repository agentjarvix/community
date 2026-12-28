---
id: events-reference
title: Referência de eventos
description: Catálogo completo de eventos de webhook do Jarvix Runtime, envelope, campos de payload e cabeçalhos Standard Webhooks.
kind: reference
lastReviewedAt: 2026-12-28
canonicalUrl: https://agentjarvix.com/pt/docs/events-reference/
---

# Referência de eventos

Todo aviso entregue pelo Jarvix Runtime—ou consultado como evento não entregue em
`GET /v1/tenants/{externalTenantId}/events`—segue o contrato `OutboxEventSchema` em `@agentjarvix/sdk/contract`.

## Envelope comum e cabeçalhos

Cabeçalhos de entrega (Standard Webhooks): `webhook-id`, `webhook-timestamp` e `webhook-signature`. Veja
[Webhooks](./webhooks.md) para verificação com `verifyWebhook` e a política de 8 tentativas (~28 horas).

| Campo | Tipo | Descrição |
| --- | --- | --- |
| `id` | `string` (UUIDv7) | ID único do evento. Use para ignorar duplicatas. |
| `event` | `string` | Nome do evento nas tabelas abaixo. |
| `externalTenantId` | `string` | Identificador do tenant. |
| `workId` | `string \| null` | UUIDv7 do trabalho em eventos de trabalho; `null` em eventos do tenant. |
| `externalRequestId` | `string \| null` | ID do pedido quando aberto pelo app; `null` se aberto no chat ou em eventos do tenant. |
| `sequence` | `number \| null` | Inteiro positivo crescente no trabalho (pode pular após exclusão de pessoa); `null` em eventos do tenant. |
| `createdAt` | `string` (ISO UTC) | Instante de criação do evento. |
| `payload` | `object` | Carga específica do evento. |

Use `ReceivedOutboxEventSchema` de `@agentjarvix/sdk/contract` para ler eventos com compatibilidade futura: eventos
novos de versões futuras do Runtime chegam como `event: "UNKNOWN"` com o nome original em `unknownEvent`, sem falhar.

## Eventos de trabalho

Eventos de trabalho são entregues em ordem por `workId`, seguindo `sequence`.

| Evento | Quando chega | Campos do `payload` |
| --- | --- | --- |
| `WORK_STARTED` | Um novo trabalho abre (por pedido do app ou no chat). | `work` |
| `QUESTION_ASKED` | Falta uma regra de negócio ou dado e o Runtime pergunta ao app. Responda até `answerBy` ou ele pergunta à `team`. | `questionId`, `question`, `answerBy` |
| `APPROVAL_REQUESTED` | Uma aprovação passa a aguardar OK, ou muda a pessoa aguardada. | `forWhom`, `approval` (com `approvalId` e `waitingFor`) |
| `CONFIRMATION_REQUESTED` | O trabalho chegou a um resultado proposto e `needsApplicationConfirmation` é `true`. | `outcome` (`ProposedOutcome`) |
| `DEADLINE_PASSED` | O `deadline` do pedido passou; o trabalho segue até o limite de insistência sem fechar compromisso sem novo OK. | `deadline` |
| `PERSON_UNREACHABLE` | Um participante não pôde ser alcançado no canal. | `person` |
| `CONTACT_REFUSED` | Um participante recusou contato para este trabalho. | `person` |
| `SEND_UNCERTAIN` | Um envio deu timeout e a entrega externa ficou incerta. | `messageId`, `person` (`null` em grupo) |
| `PARTICIPANT_CHANGED` | Participante responde pela primeira vez, responde a um aviso (`CONFIRMED`/`CANNOT`), fica para o dia seguinte (`nextAttemptAt`), é `chosen` ou recebe resultado (`CLOSED`/`WRONG_NUMBER`/`REFUSED`). | `forWhom`, `participant` |
| `WORK_CLOSED` | Trabalho encerra (`RESOLVED`, `FAILED` ou `CANCELLED`) ou se junta a outro trabalho. | `work` (com `outcome`), `forWhom?` |
| `WORK_REOPENED` | Trabalho encerrado é reaberto porque o problema voltou. | `reason` |
| `MESSAGE_AFTER_CLOSE` | Um participante responde depois que o trabalho já fechou. | `message` |

## Eventos do tenant

Eventos do tenant têm `workId: null`, `externalRequestId: null` e `sequence: null`, e nunca seguram eventos de trabalho.

| Evento | Quando chega | Campos do `payload` |
| --- | --- | --- |
| `PERSON_ERASED` | Uma pessoa e todos os seus dados foram apagados do tenant. | `personId`, `externalPersonId`, `erasedAt` |
| `TALKED_WITH` | Opcional no cadastro da aplicação (não há rota de API para ligar): alguém conversou com uma pessoa ou em um grupo. Nunca traz o texto da conversa. | `talked`, `forPerson`, `groupId` |
| `CONTACT_CHECKED` | Opcional no cadastro da aplicação (não há rota de API para ligar): verificação de canal confirmou endereço `REGISTERED` ou `UNREGISTERED`. | `person`, `address` (E.164), `result` |
| `DO_NOT_CONTACT` | A pessoa pediu para não receber mensagens. O Runtime então apenas responde mensagens iniciadas por ela, até ela dizer que pode voltar a escrever. | `person` |
| `ADDRESS_PROVEN` | Resposta a `POST /people/prove-address` depois que a pessoa confirma o código. Nada foi movido ainda—chame `POST /people/identify` para atribuir o endereço (enquanto `openWorkIds` não estiver vazio, o endereço não muda). | `person`, `address`, `currentPerson`, `openWorkIds` |
| `CONVERSATION_WITH_TEAM` | A equipe assumiu o chat manualmente (`TEAM_TYPED`) ou o Human Handover passou a conversa (`HANDOVER`). | `conversationId`, `withWhom`, `cause`, `summary?` |
| `CONVERSATION_BACK` | O Runtime voltou a responder na conversa devolvida por `APPLICATION` ou `TEAM_MESSAGE`. | `conversationId`, `cause` |
| `GROUP_MEMBER_JOINED` | Opcional no cadastro da aplicação (não há rota de API para ligar): enviado uma vez para cada pessoa que entra em um grupo escrevendo lá (nunca para membros adicionados pelo app), e também quando uma pessoa já conhecida pelo tenant adiciona o Runtime a um grupo sem escrever nada (nesse caso `sourceMessageId` não corresponde a nenhuma mensagem armazenada). | `groupId`, `groupName`, `person`, `participation`, `sourceMessageId`, `firstMember`, `newPerson`, `talkedInPrivate`, `personalAccount` |

## Próximos passos

- Veja como validar assinaturas e deduplicar entregas em [Webhooks](./webhooks.md).
- Confira os endpoints para responder `QUESTION_ASKED`, `APPROVAL_REQUESTED` e `CONFIRMATION_REQUESTED` na
  [Referência da API](./api-reference.md).
