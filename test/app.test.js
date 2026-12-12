// Teste de ponta a ponta da API: sobe o servidor numa porta livre e faz requisições de verdade.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { criarApp } from '../src/app.js';

let servidor;
let base;

before(async () => {
  servidor = createServer(criarApp({ agora: () => new Date('2026-12-01T08:00:00-03:00') }));
  await new Promise((ok) => servidor.listen(0, ok));
  base = `http://localhost:${servidor.address().port}`;
});

after(() => servidor.close());

test('GET /salas lista as salas', async () => {
  const resp = await fetch(`${base}/salas`);
  assert.equal(resp.status, 200);
  const salas = await resp.json();
  assert.ok(salas.length >= 1);
});

test('POST /reservas cria e GET /reservas mostra a reserva', async () => {
  const criar = await fetch(`${base}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sala: 'auditorio', inicio: '2026-12-02T09:00:00-03:00', fim: '2026-12-02T11:00:00-03:00', responsavel: 'prof.bruno' }),
  });
  assert.equal(criar.status, 201);
  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.ok(lista.some((r) => r.responsavel === 'prof.bruno'));
});

test('JSON inválido devolve 400', async () => {
  const resp = await fetch(`${base}/reservas`, { method: 'POST', body: '{isso não é json' });
  assert.equal(resp.status, 400);
});

// Lab 4 (SPEC-002): cancelamento de ponta a ponta.
test('CA-6 (SPEC-002): reserva criada aparece com situacao ativa', async () => {
  const resp = await fetch(`${base}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sala: 'lab-1', inicio: '2026-12-03T14:00:00-03:00', fim: '2026-12-03T16:00:00-03:00', responsavel: 'prof.ana' }),
  });
  assert.equal(resp.status, 201);
  const reserva = await resp.json();
  assert.equal(reserva.situacao, 'ativa');
  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.equal(lista.find((r) => r.id === reserva.id).situacao, 'ativa');
});

test('CA-1 (SPEC-002): cancelamento devolve 200 e GET mostra situacao cancelada', async () => {
  const criar = await fetch(`${base}/reservas`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sala: 'lab-2', inicio: '2026-12-04T14:00:00-03:00', fim: '2026-12-04T16:00:00-03:00', responsavel: 'prof.bruno' }),
  });
  const reserva = await criar.json();

  const cancelar = await fetch(`${base}/reservas/${reserva.id}/cancelamento`, { method: 'POST' });
  assert.equal(cancelar.status, 200);
  const atualizada = await cancelar.json();
  assert.equal(atualizada.situacao, 'cancelada');

  const lista = await (await fetch(`${base}/reservas`)).json();
  assert.equal(lista.find((r) => r.id === reserva.id).situacao, 'cancelada');
});

test('CA-2 (SPEC-002): depois de cancelar, o mesmo horário pode ser reservado de novo', async () => {
  const corpo = { sala: 'lab-2', inicio: '2026-12-05T14:00:00-03:00', fim: '2026-12-05T16:00:00-03:00', responsavel: 'prof.ana' };
  const criar = await fetch(`${base}/reservas`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
  const reserva = await criar.json();
  await fetch(`${base}/reservas/${reserva.id}/cancelamento`, { method: 'POST' });

  const denovo = await fetch(`${base}/reservas`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
  assert.equal(denovo.status, 201);
});

test('CA-4 (SPEC-002): cancelamento de reserva inexistente pela URL devolve 404', async () => {
  const resp = await fetch(`${base}/reservas/9999/cancelamento`, { method: 'POST' });
  assert.equal(resp.status, 404);
  const corpo = await resp.json();
  assert.match(corpo.erro, /Reserva não encontrada/);
});

test('CA-4 (SPEC-002): id vazio ou malformado pela URL devolve 404, não "Rota não encontrada"', async () => {
  for (const caminho of ['/reservas//cancelamento', '/reservas/abc/cancelamento', '/reservas/%E0%A4%A/cancelamento']) {
    const resp = await fetch(`${base}${caminho}`, { method: 'POST' });
    assert.equal(resp.status, 404, caminho);
    const corpo = await resp.json();
    assert.match(corpo.erro, /Reserva não encontrada/, caminho);
  }
});
