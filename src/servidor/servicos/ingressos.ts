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

/** Controlo de acessos: marca o ingresso como usado (uma só vez). Só o organizador do evento ou um administrador. */
export async function validarIngresso(operador: { id: string; papel: string }, codigo: string) {
  const ingresso = await bd.ingresso.findUnique({ where: { codigo }, include: { evento: true, tipoIngresso: true } });
  if (!ingresso) throw naoEncontrado('Ingresso inválido.');
  if (ingresso.evento.donoId !== operador.id && operador.papel !== 'ADMIN') throw proibido('Este ingresso não pertence a um evento seu.');
  const r = await bd.ingresso.updateMany({ where: { id: ingresso.id, usadoEm: null }, data: { usadoEm: new Date() } });
  if (r.count === 0) {
    const quando = ingresso.usadoEm?.toLocaleString('pt-AO', { timeZone: 'Africa/Luanda' });
    throw conflito(`Ingresso já utilizado${quando ? ` em ${quando}` : ''}.`);
  }
  return { valido: true, evento: ingresso.evento.titulo, tipo: ingresso.tipoIngresso.nome };
}
