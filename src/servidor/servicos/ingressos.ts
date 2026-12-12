import 'server-only';
import { randomBytes } from 'node:crypto';
import QRCode from 'qrcode';
import type { Ingresso } from '@/tipos';
import { bd } from '../bd';
import { conflito, naoEncontrado, proibido } from '../erros';

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Código legível e não adivinhável: BLT-XXXXXXXXXX (10 caracteres, 32^10 combinações). */
export function gerarCodigoIngresso(): string {
  const bytes = randomBytes(10);
  return 'BLT-' + Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]).join('');
}

export async function listarMeusIngressos(utilizadorId: string): Promise<Ingresso[]> {
  const ingressos = await bd.ingresso.findMany({
    where: { utilizadorId },
    select: {
      codigo: true, origem: true, usadoEm: true,
      evento: { select: { slug: true, titulo: true, local: true, dataInicio: true, dataFim: true, horario: true } },
      tipoIngresso: { select: { nome: true } },
    },
    orderBy: { criadoEm: 'desc' },
    take: 200,
  });
  return ingressos.map((i) => ({
    codigo: i.codigo, eventoId: i.evento.slug, titulo: i.evento.titulo, local: i.evento.local,
    dataInicio: i.evento.dataInicio.toISOString().slice(0, 10), dataFim: i.evento.dataFim?.toISOString().slice(0, 10),
    horario: i.evento.horario, tipoNome: i.tipoIngresso.nome, origem: i.origem, usado: !!i.usadoEm,
  }));
}

/** QR em SVG (cerca de 2 KB) gerado só quando o navegador o pede; a resposta é imutável e fica em cache. */
export async function obterQrSvg(utilizadorId: string, codigo: string): Promise<string> {
  const existe = await bd.ingresso.findFirst({ where: { codigo, utilizadorId }, select: { id: true } });
  if (!existe) throw naoEncontrado('Ingresso não encontrado.');
  return QRCode.toString(codigo, { type: 'svg', margin: 1, width: 240 });
}

const PADRAO_CODIGO = /BLT-[A-Z0-9]{10}/;
/** Aceita o código puro, em minúsculas, com espaços, ou dentro de um URL (ex.: a ligação do bilhete). */
export function extrairCodigo(texto: string): string | null {
  return PADRAO_CODIGO.exec(texto.toUpperCase())?.[0] ?? null;
}

/** Mostra o bilhete a quem tem a ligação (enviada por email ou WhatsApp). O código é impossível de adivinhar, por isso funciona como uma chave. */
export async function obterBilhetePublico(codigoBruto: string) {
  const codigo = extrairCodigo(codigoBruto);
  if (!codigo) return null;
  const i = await bd.ingresso.findUnique({ where: { codigo }, include: { evento: true, tipoIngresso: true } });
  if (!i) return null;
  return {
    codigo: i.codigo, evento: i.evento.titulo, local: i.evento.local, tipo: i.tipoIngresso.nome, horario: i.evento.horario,
    dataInicio: i.evento.dataInicio.toISOString().slice(0, 10), dataFim: i.evento.dataFim?.toISOString().slice(0, 10),
    usado: !!i.usadoEm, qrSvg: await QRCode.toString(i.codigo, { type: 'svg', margin: 1, width: 280 }),
  };
}

async function eventoDoOperador(operador: { id: string; papel: string }, eventoId: string) {
  const evento = await bd.evento.findFirst({ where: { OR: [{ id: eventoId }, { slug: eventoId }] }, select: { id: true, titulo: true, donoId: true } });
  if (!evento || (evento.donoId !== operador.id && operador.papel !== 'ADMIN')) throw naoEncontrado('Evento não encontrado.');
  return evento;
}

/**
 * Controlo de acessos: confirma que o ingresso existe e é deste evento e, no mesmo passo, marca-o como usado (uma só vez).
 * A actualização é atómica: dois leitores a ler o mesmo QR em simultâneo deixam entrar só um.
 */
export async function validarIngresso(operador: { id: string; papel: string }, codigoBruto: string, eventoId?: string) {
  const codigo = extrairCodigo(codigoBruto);
  if (!codigo) throw naoEncontrado('Código inválido. Não é um ingresso da Billet.');
  const evento = eventoId ? await eventoDoOperador(operador, eventoId) : null;
  const ingresso = await bd.ingresso.findUnique({ where: { codigo }, include: { evento: true, tipoIngresso: true } });
  if (!ingresso) throw naoEncontrado('Ingresso inválido.');
  if (ingresso.evento.donoId !== operador.id && operador.papel !== 'ADMIN') throw proibido('Este ingresso não pertence a um evento seu.');
  if (evento && ingresso.eventoId !== evento.id) throw proibido(`Este ingresso é para «${ingresso.evento.titulo}», não para este evento.`);
  const r = await bd.ingresso.updateMany({ where: { id: ingresso.id, usadoEm: null }, data: { usadoEm: new Date() } });
  if (r.count === 0) {
    const quando = ingresso.usadoEm?.toLocaleString('pt-AO', { timeZone: 'Africa/Luanda' });
    throw conflito(`Ingresso já utilizado${quando ? ` em ${quando}` : ''}.`);
  }
  return { valido: true, codigo, evento: ingresso.evento.titulo, tipo: ingresso.tipoIngresso.nome, origem: ingresso.origem };
}

/** Números da porta: quantos ingressos existem, quantos já entraram e o detalhe por tipo. */
export async function resumoEntrada(operador: { id: string; papel: string }, eventoId: string) {
  const evento = await eventoDoOperador(operador, eventoId);
  const [total, entraram, tipos, usadosPorTipo] = await Promise.all([
    bd.ingresso.count({ where: { eventoId: evento.id } }),
    bd.ingresso.count({ where: { eventoId: evento.id, usadoEm: { not: null } } }),
    bd.tipoIngresso.findMany({ where: { eventoId: evento.id }, select: { id: true, nome: true }, orderBy: { nome: 'asc' } }),
    bd.ingresso.groupBy({ by: ['tipoIngressoId'], where: { eventoId: evento.id, usadoEm: { not: null } }, _count: true }),
  ]);
  const totais = await bd.ingresso.groupBy({ by: ['tipoIngressoId'], where: { eventoId: evento.id }, _count: true });
  return {
    evento: evento.titulo, total, entraram,
    porTipo: tipos.map((t) => ({
      nome: t.nome, total: totais.find((x) => x.tipoIngressoId === t.id)?._count ?? 0, entraram: usadosPorTipo.find((x) => x.tipoIngressoId === t.id)?._count ?? 0,
    })),
  };
}

/** Ingressos de um pedido pago (para enviar por WhatsApp logo a seguir ao pagamento). Só o titular do pedido. */
export async function ingressosDoPedido(utilizadorId: string, pedidoId: string) {
  const l = await bd.ingresso.findMany({
    where: { pedidoId, pedido: { utilizadorId, porta: false } },
    include: { evento: { select: { titulo: true } }, tipoIngresso: { select: { nome: true } } }, orderBy: { criadoEm: 'asc' },
  });
  return l.map((i) => ({ codigo: i.codigo, evento: i.evento.titulo, tipo: i.tipoIngresso.nome }));
}
