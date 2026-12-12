# Plano da SPEC-002 · cancelar reserva

- **Card:** SPEC-002 · cancelar reserva
- **Planejador:** subagente `planejador` (contexto separado), em 12/12/2026
- **Portão humano:** plano aprovado pelo grupo antes de qualquer código
- **Fluxo:** `docs/fluxo.yaml`

## Decisões do grupo (respostas às perguntas do planejador)

1. **Corpo do 200:** devolve a reserva atualizada (com `situacao: "cancelada"`), como o `POST /reservas`.
2. **Reserva que começa exatamente agora:** 400 com "já começou" (`inicio <= agora`).
3. **Id:** inteiro positivo. `abc`, vazio, `1.5` e `0` caem no mesmo 404 "Reserva não encontrada".
4. **Rota com id vazio:** casa com a rota e devolve o 404 específico. Os testes conferem
   **"Reserva não encontrada"**, não só "não encontrada", porque "Rota não encontrada" também contém a palavra.

## Rota

`POST /reservas/:id/cancelamento` → `200` com a reserva atualizada.
Cancelar não apaga: a reserva continua no `GET /reservas` com `situacao: "cancelada"` (CA-1), então
`DELETE` mentiria sobre o efeito. `POST` num sub-recurso de ação expressa a transição de estado.

## Plano por critério

| Critério | Teste | Onde | O que muda em `src/` |
|---|---|---|---|
| CA-1 | cancelar dentro do prazo → 200 e `situacao: cancelada` (unidade + HTTP) | `test/reservas.test.js`, `test/app.test.js` | `cancelarReserva` (caminho feliz) |
| CA-2 | reserva cancelada não bloqueia novo horário (unidade + e2e) | idem | filtro no `find` do conflito |
| CA-3 | 30 min → 400 "30 minutos"; 08h31 → 200; em andamento/ontem → 400 "já começou" | `test/reservas.test.js` | janela de 30 min em `cancelarReserva` |
| CA-4 | id inexistente/inválido → 404 "Reserva não encontrada" (unidade + HTTP) | idem | validação de id + busca por `String` |
| CA-5 | já cancelada → 409; já cancelada e fora do prazo → 400 (ordem) | `test/reservas.test.js` | checagem de estado depois da janela |
| CA-6 | reserva criada tem `situacao: "ativa"` (unidade + HTTP) | idem | campo no objeto de `criarReserva` |

## Ordem dos passos

1. CA-6: teste + `situacao: 'ativa'` em `criarReserva`.
2. CA-2: teste + filtro `situacao !== 'cancelada'` no conflito.
3. CA-1: `cancelarReserva` caminho feliz (200, cópia com `situacao: 'cancelada'`).
4. CA-4: 404 para id inválido/inexistente.
5. CA-3: janela de 30 min.
6. CA-5: 409 "já cancelada" depois da janela + teste de ordem.
7. Rota `POST /reservas/:id/cancelamento` em `src/app.js` + testes HTTP.
8. Fechamento: `npm test` inteiro, `npm run segredos`, mensagens contra a skill `mensagem-de-erro`.

## Fora de escopo

Login/autoria, cancelamento pela secretaria, notificação, alterar horário, série recorrente, motivo,
desfazer, `DELETE`/filtros no `GET`, banco de dados e qualquer mudança nas regras da SPEC-001 além de `situacao`.
