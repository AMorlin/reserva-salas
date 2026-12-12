// Testes das regras de reserva. Cada teste cita o critério de aceite (CA) da SPEC que ele prova.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarReserva, cancelarReserva } from '../src/reservas.js';

const AGORA = new Date('2026-12-01T08:00:00-03:00');
const pedido = (extra = {}) => ({
  sala: 'lab-1',
  inicio: '2026-12-01T14:00:00-03:00',
  fim: '2026-12-01T16:00:00-03:00',
  responsavel: 'prof.ana',
  ...extra,
});

test('CA-1: sala livre é reservada', () => {
  const r = criarReserva([], pedido(), AGORA);
  assert.equal(r.status, 201);
  assert.equal(r.reserva.sala, 'lab-1');
  assert.equal(r.reserva.responsavel, 'prof.ana');
});

test('campo obrigatório ausente devolve 400 dizendo qual falta', () => {
  const r = criarReserva([], pedido({ responsavel: '' }), AGORA);
  assert.equal(r.status, 400);
  assert.match(r.erro, /responsavel/);
});

test('sala inexistente devolve 404', () => {
  const r = criarReserva([], pedido({ sala: 'sala-que-nao-existe' }), AGORA);
  assert.equal(r.status, 404);
});

test('fim antes do início devolve 400', () => {
  const r = criarReserva([], pedido({ fim: '2026-12-01T13:00:00-03:00' }), AGORA);
  assert.equal(r.status, 400);
});

test('CA-3: reserva que começa no passado devolve 400', () => {
  // Dado: agora são 08h. Quando: peço das 07h às 09h (começa no passado, termina no futuro)
  const r = criarReserva([], pedido({ inicio: '2026-12-01T07:00:00-03:00', fim: '2026-12-01T09:00:00-03:00' }), AGORA);
  // Então
  assert.equal(r.status, 400);
  assert.match(r.erro, /passado/i);
});

test('CA-3 (borda): reserva que começa exatamente agora é aceita', () => {
  // SPEC: só é passado se inicio < agora
  const r = criarReserva([], pedido({ inicio: '2026-12-01T08:00:00-03:00', fim: '2026-12-01T10:00:00-03:00' }), AGORA);
  assert.equal(r.status, 201);
});

test('CA-3 (fuso): instante no passado em outro fuso também devolve 400', () => {
  // 10:30Z = 07:30 em -03:00, antes de AGORA (08:00 -03:00)
  const r = criarReserva([], pedido({ inicio: '2026-12-01T10:30:00Z', fim: '2026-12-01T13:00:00Z' }), AGORA);
  assert.equal(r.status, 400);
  assert.match(r.erro, /passado/i);
});

// Lab 3: testes do CA-2 escritos ANTES de mexer em src/reservas.js.
// CA-2 (SPEC-001): conflito na mesma sala devolve 409; horário encostado e outra sala NÃO são conflito.
const criar = (extra = {}) => {
  const r = criarReserva([], pedido(extra), AGORA);
  assert.equal(r.status, 201, 'a reserva de apoio precisa ser criada');
  return r.reserva;
};

test('CA-2: horário sobreposto na mesma sala devolve 409 com a mensagem do conflito', () => {
  // Dado: lab-1 das 14h às 16h. Quando: peço o lab-1 das 15h às 17h.
  const r = criarReserva([criar()], pedido({ inicio: '2026-12-01T15:00:00-03:00', fim: '2026-12-01T17:00:00-03:00' }), AGORA);
  // Então
  assert.equal(r.status, 409);
  assert.match(r.erro, /conflito/i);
  assert.match(r.erro, /14:00 às 16:00/); // a mensagem cita o horário ocupado (skill mensagem-de-erro)
});

test('CA-2: pedido que engloba uma reserva existente devolve 409', () => {
  const existente = criar({ inicio: '2026-12-01T15:00:00-03:00', fim: '2026-12-01T16:00:00-03:00' });
  const r = criarReserva([existente], pedido({ inicio: '2026-12-01T14:00:00-03:00', fim: '2026-12-01T17:00:00-03:00' }), AGORA);
  assert.equal(r.status, 409);
  assert.match(r.erro, /conflito/i);
});

test('CA-2: pedido por dentro de uma reserva existente devolve 409', () => {
  const existente = criar({ inicio: '2026-12-01T14:00:00-03:00', fim: '2026-12-01T18:00:00-03:00' });
  const r = criarReserva([existente], pedido({ inicio: '2026-12-01T15:00:00-03:00', fim: '2026-12-01T16:00:00-03:00' }), AGORA);
  assert.equal(r.status, 409);
  assert.match(r.erro, /conflito/i);
});

test('CA-2 (borda): horário encostado NÃO é conflito', () => {
  const existente = criar(); // 14h às 16h
  const depois = criarReserva([existente], pedido({ inicio: '2026-12-01T16:00:00-03:00', fim: '2026-12-01T18:00:00-03:00' }), AGORA);
  const antes = criarReserva([existente], pedido({ inicio: '2026-12-01T12:00:00-03:00', fim: '2026-12-01T14:00:00-03:00' }), AGORA);
  assert.equal(depois.status, 201);
  assert.equal(antes.status, 201);
});

test('CA-2: outra sala no mesmo horário NÃO é conflito', () => {
  const existente = criar(); // lab-1
  const r = criarReserva([existente], pedido({ sala: 'lab-2' }), AGORA);
  assert.equal(r.status, 201);
  assert.equal(r.reserva.sala, 'lab-2');
});

// Lab 4 (SPEC-002): cancelamento. Testes escritos ANTES do código.
// Reservas de apoio para cancelamento ficam em 02/12 (mais de 30 min depois de AGORA, 01/12 08h).
const reservaFutura = (extra = {}) => criar({ inicio: '2026-12-02T14:00:00-03:00', fim: '2026-12-02T16:00:00-03:00', ...extra });

// Reserva que já começou não pode ser criada pela regra do CA-3 da SPEC-001; montamos o objeto à mão.
const reservaBruta = (extra = {}) => ({
  id: 99,
  sala: 'lab-1',
  inicio: '2026-12-01T07:00:00-03:00',
  fim: '2026-12-01T09:00:00-03:00',
  responsavel: 'prof.ana',
  situacao: 'ativa',
  ...extra,
});

test('CA-6 (SPEC-002): reserva criada tem situacao ativa', () => {
  const r = criarReserva([], pedido({ inicio: '2026-12-02T14:00:00-03:00', fim: '2026-12-02T16:00:00-03:00' }), AGORA);
  assert.equal(r.status, 201);
  assert.equal(r.reserva.situacao, 'ativa');
});

test('CA-2 (SPEC-002): reserva cancelada não bloqueia novo horário na mesma sala', () => {
  const cancelada = { ...reservaFutura(), situacao: 'cancelada' };
  const r = criarReserva([cancelada], pedido({ inicio: '2026-12-02T14:00:00-03:00', fim: '2026-12-02T16:00:00-03:00' }), AGORA);
  assert.equal(r.status, 201);
  assert.equal(r.reserva.situacao, 'ativa');
});

test('CA-1 (SPEC-002): cancelar reserva dentro do prazo devolve 200 e situacao cancelada', () => {
  const existente = reservaFutura();
  const r = cancelarReserva([existente], existente.id, AGORA);
  assert.equal(r.status, 200);
  assert.equal(r.reserva.situacao, 'cancelada');
  assert.equal(r.reserva.id, existente.id);
});

test('CA-4 (SPEC-002): id inexistente devolve 404 citando Reserva não encontrada', () => {
  const r = cancelarReserva([reservaFutura()], 12345, AGORA);
  assert.equal(r.status, 404);
  assert.match(r.erro, /Reserva não encontrada/);
});

test('CA-4 (SPEC-002): id em formato inválido tem a mesma resposta', () => {
  for (const id of ['abc', '', '1.5', '0', null]) {
    const r = cancelarReserva([reservaFutura()], id, AGORA);
    assert.equal(r.status, 404, `id ${JSON.stringify(id)}`);
    assert.match(r.erro, /Reserva não encontrada/);
  }
});

test('CA-3 (SPEC-002): cancelar reserva que começa em 30 minutos devolve 400 citando 30 minutos', () => {
  const existente = criar({ inicio: '2026-12-01T08:30:00-03:00', fim: '2026-12-01T10:00:00-03:00' });
  const r = cancelarReserva([existente], existente.id, AGORA);
  assert.equal(r.status, 400);
  assert.match(r.erro, /30 minutos/i);
});

test('CA-3 (SPEC-002, borda): reserva que começa em 08h31 pode ser cancelada', () => {
  const existente = criar({ inicio: '2026-12-01T08:31:00-03:00', fim: '2026-12-01T10:00:00-03:00' });
  const r = cancelarReserva([existente], existente.id, AGORA);
  assert.equal(r.status, 200);
  assert.equal(r.reserva.situacao, 'cancelada');
});

test('CA-3 (SPEC-002): reserva em andamento e reserva de ontem citam "já começou"', () => {
  const emAndamento = reservaBruta(); // 07h às 09h, agora 08h
  const ontem = reservaBruta({ id: 100, inicio: '2026-11-30T14:00:00-03:00', fim: '2026-11-30T16:00:00-03:00' });
  for (const existente of [emAndamento, ontem]) {
    const r = cancelarReserva([existente], existente.id, AGORA);
    assert.equal(r.status, 400);
    assert.match(r.erro, /já começou/i);
  }
});

test('CA-5 (SPEC-002): cancelar reserva já cancelada devolve 409 citando já cancelada', () => {
  const existente = reservaFutura();
  const primeira = cancelarReserva([existente], existente.id, AGORA);
  assert.equal(primeira.status, 200);
  const segunda = cancelarReserva([primeira.reserva], existente.id, AGORA);
  assert.equal(segunda.status, 409);
  assert.match(segunda.erro, /já cancelada/i);
});

test('CA-5 (SPEC-002, ordem): já cancelada e fora do prazo devolve 400, não 409', () => {
  const existente = { ...reservaBruta({ inicio: '2026-12-01T08:30:00-03:00', fim: '2026-12-01T10:00:00-03:00' }), situacao: 'cancelada' };
  const r = cancelarReserva([existente], existente.id, AGORA);
  assert.equal(r.status, 400);
  assert.match(r.erro, /30 minutos/i);
});
