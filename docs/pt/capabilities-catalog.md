---
id: capabilities-catalog
title: Catálogo de capabilities
description: Referência das capabilities do Jarvix para lidar com pessoas, entender o dono e o negócio e agir no mundo real.
kind: reference
lastReviewedAt: 2027-01-01
canonicalUrl: https://agentjarvix.com/pt/docs/capabilities-catalog/
---

# Catálogo de capabilities

As capabilities do Jarvix são pacotes modulares que reúnem o que um agente sabe fazer em três frentes: **lidar com
pessoas**, **entender o dono e o negócio dele** e **agir no mundo real**. Cada agente liga apenas as capabilities de que
precisa.

Conversar com várias pessoas por um mesmo objetivo (`maximumActiveContacts` no agente) e perguntar à equipe do tenant
quando o agente não sabe responder (**Ajuda da Equipe**) fazem parte do próprio Runtime e não são capabilities.

## Lidar com pessoas

### Follow-up

Escreve novamente por conta própria no momento certo quando alguém não respondeu ou quando um trabalho aberto precisa
de atenção. O agente ou o pedido define o ritmo e o limite de insistência; sem uma escolha, o Follow-up envia no máximo
três mensagens a mais após a primeira sem resposta. Um follow-up sobre uma pessoa que nasceu em um grupo vai para esse
grupo enquanto ela estiver lá (caso contrário no privado, podendo mudar de lugar a pedido nas duas direções). Quando um
caso ganha uma nova data, o novo follow-up substitui os follow-ups agendados para a data anterior, mantendo intactos os
compromissos sobre outros assuntos do mesmo caso. Não insiste em trabalhos abertos por `Delegated Conversations`, salvo
configuração em contrário.

### Delegated Conversations

Permite que alguém em uma conversa peça ao Jarvix para avisar, perguntar ou combinar algo com outra pessoa (por
exemplo, "avisa o Lucas que o ensaio mudou para as 20h"). Abre um trabalho próprio e devolve o resultado—bem como
eventual resposta tardia após o encerramento—para onde o pedido foi feito (no grupo quando pedido lá, ou no privado).

### Notice with Confirmation

Envia o mesmo aviso para uma lista de pessoas—com o nome de cada uma na saudação—e acompanha quem confirmou
(`CONFIRMED`), quem não pode (`CANNOT`) e quem ainda falta responder via eventos `PARTICIPANT_CHANGED`.

### Interview

Conversa naturalmente para coletar informações estruturadas pedidas pela sua aplicação (como opções de configuração de
um agente ou dados de cadastro). Pergunta apenas o que falta, aos poucos, aproveita o que a pessoa já disse e nunca
inventa dados.

### Negotiation

Permite que o Jarvix feche uma oferta com a outra parte sem perguntar de novo quando a oferta respeita limites
previamente aprovados (por exemplo, `capabilitySettings: { negotiation: { limits: "Até R$ 3.000" } }`). Sem ela ligada,
o Jarvix sempre mostra a oferta exata e aguarda OK explícito. O Jarvix nunca revela seu limite de negociação à outra
parte.

### Human Handover

Passa uma conversa para alguém da equipe do tenant seguindo estritamente as regras configuradas: quando passar, para
quem, quem vem depois e quem pode devolver. Emite `CONVERSATION_WITH_TEAM` com resumo para a equipe e fica em silêncio
até a conversa voltar (`CONVERSATION_BACK`).

### Images

Responde com uma imagem pronta—como uma lista, tabela ou gráfico—quando uma visualização funciona melhor do que texto
puro no chat.

## Entender o dono e o negócio

### Informações do negócio

Responde com o que o dono e a equipe autorizada cadastraram para o tenant: regras confirmadas do negócio (sempre
presentes no contexto do agente) e trechos buscados no service [`knowledge-base`](./services-overview.md)—que lê sites
inteiros registrados, os PDFs, arquivos Word e planilhas para os quais esses sites apontam, arquivos enviados pelo dono
(PDFs, fotos e áudios transcritos) e notas da equipe. Toda resposta cita a fonte e nunca inventa fatos; quando os
documentos não trazem a resposta, o agente avisa (ou consulta a equipe pela Ajuda da Equipe / encaminha para
`notFoundPlace`), e dados que mudam a todo instante, como horários livres, são perguntados ao app.

### Media Reading

Ouve áudios e notas de voz, analisa fotos e lê PDFs enviados nas conversas. Quando está desligada em um agente, o Jarvix
informa que lê apenas texto.

### Aprendizado

Aprende com o que já aconteceu como o dono gosta de trabalhar e o que funciona melhor no negócio dele—preferências de
abordagem, horários e o que perguntar antes—mantendo tudo isolado e sem nunca dispensar aprovações exigidas.

## Agir no mundo real

### Web Search

Consulta informações públicas na internet durante a conversa quando o agente precisa de dados que não estão no seu app
nem nos services conectados.

### Navegador

Usa os sites que o dono registrou para o tenant (por meio do service [`web-browser`](./services-overview.md)), mesmo
quando esses sistemas não têm API. Cada site registrado reúne endereço, login selado opcional (usuário, senha e chave de
autenticador, nunca expostos ao modelo), quem pode acionar (`TEAM` ou `EVERYONE`) e um texto de orientação dizendo o que
consultar ou fazer lá. Cada pessoa tem um navegador isolado: o agente consulta dados, faz perguntas ou preenche
formulários de uma página, volta para conferir quando a resposta no site leva horas ou dias e traz a resposta de volta à
mesma conversa. Antes de enviar qualquer coisa em um site, aguarda um OK explícito para aquela página, aqueles valores e
aquele botão—a menos que o dono tenha liberado aquele botão na lista do site (e, mesmo assim, campos de texto livre com
dados pessoais de quem pediu continuam aguardando OK).

### Ligações

Liga para serviços que só atendem por telefone, como centrais de atendimento: passa pelo menu, aguarda na espera,
lida com transferências e devolve o resumo com protocolo.

### E-mail

Lê faturas, comprovantes e protocolos que chegam por e-mail e escreve para empresas em nome da pessoa.

### Agenda

Coloca diretamente na agenda da pessoa o que foi combinado, como a visita de um técnico ou uma reunião.

### Compras e pagamentos

Compra uma peça ou paga um serviço pela pessoa, mediante aprovação explícita dela, devolvendo o comprovante como prova.

### Sinais do mundo

Acompanha sinais de fora da conversa—como previsão do tempo, avisos de concessionárias, vencimentos ou ciclos de
manutenção aprendidos—e age de forma proativa nos trabalhos abertos que isso afeta.

## Próximos passos

- Entenda como capabilities são ligadas e isoladas em [Capabilities](./capabilities-overview.md).
- Crie sua própria capability em [Escrever uma capability](./write-a-capability.md).
