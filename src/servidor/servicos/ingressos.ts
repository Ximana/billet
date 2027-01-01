import 'server-only';
import { randomBytes } from 'node:crypto';
import QRCode from 'qrcode';
import type { Ingresso } from '@/tipos';
import { bd } from '../bd';
import { ErroAplicacao, conflito, naoEncontrado, proibido } from '../erros';
import { enviarEmail, modelos } from '../email';
import { limitar } from '../limitador';
import { registar } from '../registo';
import { agoraEmLuanda } from '../relatorios/formato';

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Código legível e não adivinhável: BLT-XXXXXXXXXX (10 caracteres, 32^10 combinações). */
export function gerarCodigoIngresso(): string {
  const bytes = randomBytes(10);
  return 'BLT-' + Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]).join('');
}

export const POR_PAGINA = 24;
export const contarMeusIngressos = async (utilizadorId: string) => Math.ceil((await bd.ingresso.count({ where: { utilizadorId } })) / POR_PAGINA);

export async function listarMeusIngressos(utilizadorId: string, pagina = 1): Promise<Ingresso[]> {
  const ingressos = await bd.ingresso.findMany({
    where: { utilizadorId },
    select: {
      codigo: true, origem: true, usadoEm: true, anuladoEm: true, criadoEm: true, utilizadorId: true, pedido: { select: { utilizadorId: true } },
      evento: { select: { slug: true, titulo: true, local: true, dataInicio: true, dataFim: true, horario: true, estado: true, alteradoEm: true, ligacaoAcesso: true } },
      tipoIngresso: { select: { nome: true } },
    },
    orderBy: { criadoEm: 'desc' },
    skip: (pagina - 1) * POR_PAGINA,
    take: POR_PAGINA,
  });
  return ingressos.map((i) => ({
    anulado: !!i.anuladoEm,
    ...(!i.anuladoEm && i.evento.ligacaoAcesso && { ligacaoAcesso: i.evento.ligacaoAcesso }),
    podeReembolso: !!i.evento.alteradoEm && i.criadoEm < i.evento.alteradoEm && !i.usadoEm && !i.anuladoEm && i.pedido?.utilizadorId === i.utilizadorId,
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
    usado: !!i.usadoEm, anulado: !!i.anuladoEm, ligacaoAcesso: i.anuladoEm ? null : i.evento.ligacaoAcesso, qrSvg: await QRCode.toString(i.codigo, { type: 'svg', margin: 1, width: 280 }),
  };
}

async function eventoDoOperador(operador: { id: string; papel: string }, eventoId: string) {
  const evento = await bd.evento.findFirst({ where: { OR: [{ id: eventoId }, { slug: eventoId }] }, select: { id: true, titulo: true, donoId: true } });
  if (!evento || (evento.donoId !== operador.id && operador.papel !== 'ADMIN')) throw naoEncontrado('Evento não encontrado.');
  return evento;
}

/** Dias em que o evento decorre (os das sessões; sem sessões, do primeiro ao último dia). */
export function diasDoEvento(e: { dataInicio: Date; dataFim: Date | null; sessoes: { data: Date }[] }): string[] {
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  if (e.sessoes.length) return [...new Set(e.sessoes.map((s) => iso(s.data)))].sort();
  const dias: string[] = [];
  for (const d = new Date(e.dataInicio); d <= (e.dataFim ?? e.dataInicio); d.setUTCDate(d.getUTCDate() + 1)) dias.push(iso(d));
  return dias;
}

/**
 * Controlo de acessos: confirma que o ingresso existe, é deste evento e é hoje e, no mesmo passo, regista a entrada
 * (uma por dia: um evento de vários dias deixa entrar em cada um). A chave (ingresso, dia) impede duas entradas
 * com dois leitores em simultâneo. `forcar` permite entrar fora do dia e fica registado.
 */
export async function validarIngresso(operador: { id: string; papel: string; email?: string }, codigoBruto: string, eventoId?: string, forcar = false) {
  const codigo = extrairCodigo(codigoBruto);
  if (!codigo) throw naoEncontrado('Código inválido. Não é um ingresso da Billet.');
  const evento = eventoId ? await eventoDoOperador(operador, eventoId) : null;
  const ingresso = await bd.ingresso.findUnique({ where: { codigo }, include: { evento: { include: { sessoes: true } }, tipoIngresso: true, entradas: true } });
  if (!ingresso) throw naoEncontrado('Ingresso inválido.');
  if (ingresso.evento.donoId !== operador.id && operador.papel !== 'ADMIN') throw proibido('Este ingresso não pertence a um evento seu.');
  if (evento && ingresso.eventoId !== evento.id) throw proibido(`Este ingresso é para «${ingresso.evento.titulo}», não para este evento.`);
  if (ingresso.anuladoEm) throw conflito('Este ingresso foi anulado.');

  const hoje = agoraEmLuanda().isoData;
  const jaEntrou = (quando: Date) => conflito(`Ingresso já utilizado em ${quando.toLocaleString('pt-AO', { timeZone: 'Africa/Luanda' })}.`);
  const anterior = ingresso.entradas.find((e) => e.dia === hoje);
  if (anterior) throw jaEntrou(anterior.criadoEm);
  const noDia = diasDoEvento(ingresso.evento).includes(hoje);
  if (!noDia && !forcar) throw new ErroAplicacao('Hoje não é dia deste evento.', 409, { forcar: '1' });

  const r = await bd.entradaIngresso.createMany({ data: [{ ingressoId: ingresso.id, dia: hoje }], skipDuplicates: true });
  if (r.count === 0) throw jaEntrou(new Date());
  await bd.ingresso.updateMany({ where: { id: ingresso.id, usadoEm: null }, data: { usadoEm: new Date() } });
  if (!noDia && operador.email) await registar({ id: operador.id, email: operador.email }, 'ingresso.entrada-forcada', codigo, ingresso.evento.titulo);
  return { valido: true, codigo, evento: ingresso.evento.titulo, tipo: ingresso.tipoIngresso.nome, origem: ingresso.origem };
}

/** Passa o ingresso para outra pessoa. O código muda, para o QR antigo deixar de servir. */
export async function transferirIngresso(utilizadorId: string, codigo: string, email: string) {
  await limitar(`transferencia:${utilizadorId}`, 20, 60 * 60_000);
  const i = await bd.ingresso.findFirst({
    where: { codigo: extrairCodigo(codigo) ?? '', utilizadorId }, include: { evento: { include: { sessoes: true } }, utilizador: true },
  });
  if (!i) throw naoEncontrado('Ingresso não encontrado.');
  if (i.anuladoEm) throw conflito('Este ingresso foi anulado.');
  if (i.usadoEm) throw conflito('Este ingresso já foi utilizado.');
  const ultimo = diasDoEvento(i.evento).at(-1)!;
  if (ultimo < agoraEmLuanda().isoData) throw conflito('O evento já terminou.');
  if (i.utilizador!.email === email) throw conflito('Este ingresso já é seu.');

  const destino = await bd.utilizador.findFirst({ where: { email, emailVerificadoEm: { not: null }, eliminadoEm: null } });
  const novo = gerarCodigoIngresso();
  const r = await bd.ingresso.updateMany({
    where: { id: i.id, codigo: i.codigo, utilizadorId },
    data: { codigo: novo, utilizadorId: destino?.id ?? null, emailDestinatario: destino ? null : email },
  });
  if (r.count === 0) throw conflito('Este ingresso mudou entretanto. Actualize a página.');
  await enviarEmail(email, () => modelos.aviso({
    nome: destino?.nome ?? 'participante', assunto: `Recebeu um ingresso: ${i.evento.titulo}`, titulo: 'Recebeu um ingresso',
    linhas: [`${i.utilizador!.nome} transferiu-lhe um ingresso para «${i.evento.titulo}».`, `Código: ${novo}. Apresente o QR à entrada.`],
    accao: { rotulo: 'Ver o ingresso', caminho: `/bilhete/${novo}` },
  }));
}

/** Números da porta: quantos ingressos existem, quantos já entraram e o detalhe por tipo. */
export async function resumoEntrada(operador: { id: string; papel: string }, eventoId: string) {
  const evento = await eventoDoOperador(operador, eventoId);
  const [total, entraram, tipos, usadosPorTipo] = await Promise.all([
    bd.ingresso.count({ where: { eventoId: evento.id, anuladoEm: null } }),
    bd.ingresso.count({ where: { eventoId: evento.id, usadoEm: { not: null } } }),
    bd.tipoIngresso.findMany({ where: { eventoId: evento.id }, select: { id: true, nome: true }, orderBy: { nome: 'asc' } }),
    bd.ingresso.groupBy({ by: ['tipoIngressoId'], where: { eventoId: evento.id, usadoEm: { not: null } }, _count: true }),
  ]);
  const totais = await bd.ingresso.groupBy({ by: ['tipoIngressoId'], where: { eventoId: evento.id, anuladoEm: null }, _count: true });
  return {
    evento: evento.titulo, total, entraram,
    porTipo: tipos.map((t) => ({
      nome: t.nome, total: totais.find((x) => x.tipoIngressoId === t.id)?._count ?? 0, entraram: usadosPorTipo.find((x) => x.tipoIngressoId === t.id)?._count ?? 0,
    })),
  };
}

/**
 * Ingressos de um pedido pago (para enviar por WhatsApp logo a seguir ao pagamento). Só o titular do pedido e só os
 * que ainda estão na sua conta: um ingresso transferido muda de código e o antigo dono não o pode voltar a ler.
 */
export async function ingressosDoPedido(utilizadorId: string, pedidoId: string) {
  const l = await bd.ingresso.findMany({
    where: { pedidoId, utilizadorId, anuladoEm: null, pedido: { utilizadorId, porta: false } },
    include: { evento: { select: { titulo: true } }, tipoIngresso: { select: { nome: true } } }, orderBy: { criadoEm: 'asc' },
  });
  return l.map((i) => ({ codigo: i.codigo, evento: i.evento.titulo, tipo: i.tipoIngresso.nome }));
}
