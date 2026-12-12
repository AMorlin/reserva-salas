// Regras de reserva de salas (SPEC-001).
// Funções puras: recebem os dados e devolvem um resultado { status, reserva | erro }.
// Não leem relógio nem banco por conta própria, por isso são fáceis de testar.
import { salaExiste } from './salas.js';

const CAMPOS_OBRIGATORIOS = ['sala', 'inicio', 'fim', 'responsavel'];

// Mostra o horário no fuso da faculdade (Fortaleza, -03:00) para a mensagem de erro.
const horaLocal = (iso) =>
  new Date(iso).toLocaleTimeString('pt-BR', { timeZone: 'America/Fortaleza', hour: '2-digit', minute: '2-digit' });

/**
 * Tenta criar uma reserva.
 * @param {Array} reservas  reservas que já existem
 * @param {object} pedido   { sala, inicio, fim, responsavel } com datas em ISO 8601
 * @param {Date} agora      momento atual (injetado para o teste controlar o tempo)
 */
export function criarReserva(reservas, pedido, agora = new Date()) {
  const faltando = CAMPOS_OBRIGATORIOS.filter((campo) => !pedido?.[campo]);
  if (faltando.length) return { status: 400, erro: `Campos obrigatórios: ${faltando.join(', ')}` };

  if (!salaExiste(pedido.sala)) return { status: 404, erro: `Sala não encontrada: ${pedido.sala}` };

  const inicio = new Date(pedido.inicio);
  const fim = new Date(pedido.fim);
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime())) {
    return { status: 400, erro: 'Datas inválidas: use ISO 8601, ex.: 2026-12-01T14:00:00-03:00' };
  }
  if (fim <= inicio) return { status: 400, erro: 'O fim precisa ser depois do início' };

  // CA-3 (SPEC-001): só é passado se inicio < agora; começar exatamente agora é permitido.
  if (inicio < agora) return { status: 400, erro: 'Não é possível reservar no passado' };

  // CA-2 (SPEC-001): conflito de horário na mesma sala devolve 409.
  // Sobreposição usa < dos dois lados, então horário encostado (fim == outro início) não é conflito.
  // CA-2 (SPEC-002): reserva cancelada não ocupa mais o horário.
  const conflito = reservas.find(
    (r) => r.situacao !== 'cancelada' && r.sala === pedido.sala && inicio < new Date(r.fim) && new Date(r.inicio) < fim,
  );
  if (conflito) {
    return {
      status: 409,
      erro: `Horário em conflito: o ${pedido.sala} já tem reserva das ${horaLocal(conflito.inicio)} às ${horaLocal(conflito.fim)}. Escolha outro horário ou outra sala`,
    };
  }

  const reserva = {
    id: reservas.length + 1,
    sala: pedido.sala,
    inicio: inicio.toISOString(),
    fim: fim.toISOString(),
    responsavel: pedido.responsavel,
    situacao: 'ativa',
  };
  return { status: 201, reserva };
}

/**
 * Tenta cancelar uma reserva (SPEC-002).
 * @param {Array} reservas  reservas que já existem
 * @param {number|string} id  id da reserva (a rota entrega string)
 * @param {Date} agora      momento atual (injetado para o teste controlar o tempo)
 */
export function cancelarReserva(reservas, id, agora = new Date()) {
  // Ordem do AGENTS.md: existe (404) -> regras do pedido (400) -> estado (409).
  const numero = typeof id === 'string' && id.trim() !== '' ? Number(id) : id;
  if (!Number.isInteger(numero) || numero <= 0) {
    const citado = id === undefined || id === null || String(id).trim() === '' ? '' : `: ${id}`;
    return { status: 404, erro: `Reserva não encontrada${citado}. Veja GET /reservas` };
  }

  const alvo = reservas.find((r) => String(r.id) === String(numero));
  if (!alvo) return { status: 404, erro: `Reserva não encontrada: ${numero}. Veja GET /reservas` };

  // CA-3 (SPEC-002): só cancela até 30 minutos antes do início.
  const inicio = new Date(alvo.inicio);
  if (inicio <= agora) {
    return {
      status: 400,
      erro: 'Não é possível cancelar: a reserva já começou. Só é possível cancelar até meia hora antes do início',
    };
  }
  if (inicio - agora <= 30 * 60 * 1000) {
    return {
      status: 400,
      erro: 'Não é possível cancelar com 30 minutos ou menos para o início: cancele até 30 minutos antes',
    };
  }

  // CA-5 (SPEC-002): repetir o cancelamento é conflito com o estado (409), depois da regra do prazo.
  if (alvo.situacao === 'cancelada') {
    return { status: 409, erro: 'Reserva já cancelada: consulte GET /reservas para ver a agenda atual' };
  }

  return { status: 200, reserva: { ...alvo, situacao: 'cancelada' } };
}
