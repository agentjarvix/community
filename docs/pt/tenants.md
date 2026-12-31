---
id: tenants
title: Clientes (tenants)
description: Crie, consulte, atualize e desative tenants isolados com horários de contato, personalidade, grupos e capabilities próprias.
kind: guide
lastReviewedAt: 2026-12-31
canonicalUrl: https://agentjarvix.com/pt/docs/tenants/
---

# Clientes (tenants)

Um **tenant** é um cliente do seu aplicativo—por exemplo, uma academia, uma clínica ou uma loja. O Jarvix mantém
números, pessoas, grupos, conversas, memória e capabilities completamente isolados para cada tenant.

Você identifica cada tenant com o seu próprio `externalTenantId`. Criar um tenant novo não exige nada no provedor OAuth:
toda chamada fica automaticamente restrita aos tenants da sua aplicação.

## Criar um tenant

Envie `POST https://api.agentjarvix.com/v1/tenants`:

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

Retorna `201 Created` com o objeto completo do tenant, ou `409 Conflict` (`tenant_exists`) se esse `externalTenantId` já
existir na sua aplicação.

## Ler e atualizar um tenant

- `GET /v1/tenants/{externalTenantId}` — retorna a configuração completa do tenant.
- `PATCH /v1/tenants/{externalTenantId}` — altera apenas os campos enviados. Enviar `null` remove um campo opcional
  (voltando ao padrão). Em `capabilities`, cada chave enviada **substitui a entrada inteira daquela capability**, então
  `{ "enabled": false }` também limpa suas `settings`. Ligar uma capability que não está disponível na sua aplicação
  retorna `400`.

## Configurações do tenant

| Campo | Obrigatório | Padrão | Descrição |
| --- | --- | --- | --- |
| `externalTenantId` | Sim | — | Seu identificador estável para o cliente. |
| `name` | Sim | — | Nome de exibição do tenant. |
| `timeZone` | Sim | — | Fuso IANA (por exemplo `America/Sao_Paulo`). |
| `locale` | Sim | — | Locale BCP 47 (por exemplo `pt-BR`). |
| `contactHours` | Sim | — | Janelas permitidas para iniciar contato (`weekdays` de 1=seg a 7=dom, `start` e `end` `HH:MM`). |
| `status` | Não (só `PATCH`) | `ACTIVE` | `ACTIVE` ou `INACTIVE`. Aceito apenas em `PATCH` (enviar `status` em `POST` retorna `400`). |
| `personality` | Não | `{}` | Campos opcionais `name`, `tone`, `personality`, `disclosesVirtualAssistant` e `otherSubjects`. |
| `retentionDays` | Não | `null` | Dias para manter conversas e memória; `null` mantém até pedido de exclusão. |
| `maximumActiveContacts` | Não | `3` | Máximo de pessoas com quem o Jarvix fala ao mesmo tempo em um mesmo trabalho. |
| `applicationAnswerMinutes` | Não | `30` | Minutos que o Jarvix espera seu app responder `QUESTION_ASKED` antes de perguntar à `team`. |
| `team` | Não | `[]` | Lista ordenada de pessoas da equipe consultadas se o app não responder no prazo. |
| `approvalEnabled` | Não | `true` | Quando `false`, ações que exigem OK nunca são executadas (elas não rodam sem aprovação). |
| `approvalRequirements` | Não | `[]` | Ações extras que sempre exigem OK neste tenant, com quem aprova (veja a ordem de aprovadores em [Pedidos e trabalho](./requests-and-work.md)). |
| `groupsEnabled` | Não | `false` | Liga a participação em grupos de canais. |
| `groupSpeaksBySelf` | Não | `["WORK_IN_PROGRESS"]` | Quando o Jarvix fala em grupos sem ser chamado (`WORK_IN_PROGRESS`, `CAN_HELP`). |
| `groupWorkDecidedBy` | Não | `REQUESTER` | Quem decide em trabalho aberto em grupo (`REQUESTER` ou `ANY_MEMBER`). |
| `answersStrangers` | Não | `false` | Define se responde a quem escreve fora de qualquer trabalho em andamento. |
| `memoryExcludedSubjects` | Não | `[]` | Assuntos em texto simples que nunca entram na memória (por exemplo `"dados clínicos"`). |
| `tenantDataPeople` | Não | `[]` | Pessoas autorizadas a ver dados do tenant inteiro no privado (`x-jarvix-tenant-access: true`). |
| `capabilities` | Não | `{}` | Mapa de nome da capability para `{ enabled, settings? }`. |

## Desativar um tenant ou desligar uma capability

- **Desativar um tenant (`status: "INACTIVE"`):** Nada novo começa. Trabalhos já em andamento seguem até concluir, e as
  pessoas do tenant continuam sendo respondidas sobre eles.
- **Desligar uma capability:** Nada novo começa com aquela capability, enquanto trabalhos já em andamento terminam com
  ela.

Nos dois casos, você pode listar os trabalhos abertos em `GET /v1/tenants/{externalTenantId}/work` e dizer
explicitamente ao Jarvix para concluí-los ou cancelá-los com `POST /v1/tenants/{externalTenantId}/work/settle`
(`{ "decision": "FINISH" }` ou `{ "decision": "CANCEL" }`, opcionalmente filtrado por `capability`).

## Apagar uma pessoa ou um tenant

- **Apagar uma pessoa:** Cancela primeiro os trabalhos abertos da pessoa (avisando quem já foi contatado de que não é
  mais necessário) e depois remove os registros e a memória dela naquele tenant. A própria pessoa pode pedir ao agente
  em conversa privada para apagá-la, ou o operador pode executar o comando de exclusão de pessoa do Runtime.
- **Apagar um tenant:** O comando de exclusão de tenant do Runtime mostra primeiro os IDs e contagens antes de qualquer
  confirmação. Após confirmado, fecha o tenant para novas mensagens, aguarda trabalhos em andamento terminarem, libera
  o número de WhatsApp, apaga a memória, remove os registros e coloca os arquivos armazenados na fila de remoção—com
  retomada segura se for interrompido.
- **Cópia das mensagens na conexão do WhatsApp:** Quando uma pessoa pede ao agente para apagar seus dados (ou é apagada
  no Runtime), o agente avisa que a conexão do WhatsApp mantém uma cópia das mensagens separada da exclusão por pessoa
  do Runtime (atualmente sem prazo automático de expiração; liberar ou apagar o número inteiro remove os dados da conta
  na conexão).

## Próximos passos

- Envie trabalho para o tenant em [Pedidos e trabalho](./requests-and-work.md).
- Consulte todos os endpoints na [Referência da API](./api-reference.md).
