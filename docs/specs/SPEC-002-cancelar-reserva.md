# SPEC-002 · Cancelar reserva

- **Situação:** aprovada · implementada (PR #4)
- **Dono:** coordenação do curso

## Problema
Professores não possuem opção de cancelar uma sala reservada. A sala fica ocupada no sistema, mas livre fisicamente.

## Quem usa
Professores (cerca de 80) cancelam a reserva; a secretaria consulta a agenda e vê o horário liberado. 3 salas.

## Critérios de aceite
- **CA-1** · Dado agora = 01/12 08h00 e uma reserva do lab-1 em 02/12 das 14h às 16h, quando o cancelamento
  dessa reserva é solicitado, então recebe 200 e a reserva aparece em `GET /reservas` com `situacao: "cancelada"`.
- **CA-2** · Dado uma reserva do lab-1 das 14h às 16h que foi cancelada, quando outra pessoa reserva o lab-1
  das 14h às 16h, então a reserva é criada (201).
- **CA-3** · Dado agora = 08h00 e uma reserva que começa às 08h30, quando o cancelamento é solicitado, então recebe
  400 com mensagem que cita "30 minutos". Uma reserva que começa às 08h31 é cancelada (200).
  Dado agora = 08h00, uma reserva que começou às 07h00 (em andamento) e uma de ontem também recebem 400,
  com mensagem que cita "já começou".
- **CA-4** · Dado que não existe reserva com o id pedido, quando o cancelamento é solicitado, então recebe 404
  com mensagem que cita "não encontrada". Id em formato inválido (`abc`, vazio) tem a mesma resposta.
- **CA-5** · Dado uma reserva já cancelada, quando o cancelamento é solicitado de novo, então recebe 409 com
  mensagem que cita "já cancelada". Se ela também estiver fora do prazo, recebe 400 (CA-3), pela ordem das
  validações do AGENTS.md.
- **CA-6** · Dado uma reserva criada e não cancelada, quando consulto `GET /reservas`, então ela aparece com
  `situacao: "ativa"`.

## Fora de escopo
- Login e controle de quem cancela: até existir login, qualquer pessoa pode cancelar qualquer reserva.
- Aviso ou notificação à secretaria.
- Cancelamento pela secretaria ou por um admin.
- Alterar horário em vez de cancelar.
- Cancelar uma série recorrente.
- Motivo do cancelamento.
- Desfazer o cancelamento.

## Riscos e perguntas
- **Dependência:** o CA-2 só prova algo depois do CA-2 da SPEC-001 (conflito → 409, Lab 3). A regra de conflito
  precisa ignorar reservas com `situacao: "cancelada"`.
- Fuso horário: como na SPEC-001, datas em ISO 8601 com fuso (ex.: `-03:00`).
- Decidido: "fora do prazo" é início em até 30 min a partir de agora, incluindo reservas passadas e em andamento.
- Decidido: códigos de erro seguem a convenção do AGENTS.md (400, 404, 409).
- Decidido: reserva não cancelada tem `situacao: "ativa"` explícita (CA-6). **Impacto na SPEC-001:** a resposta
  do `POST /reservas` passa a trazer o campo. Os testes atuais não comparam o objeto inteiro, então não quebram.
- Decidido: `POST /reservas/:id/cancelamento`, 200 com a reserva atualizada (`docs/plano-spec-002.md`).
