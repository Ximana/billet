import 'server-only';
import type { Prisma } from '@prisma/client';
import { bd } from '../bd';
import { conflito, naoEncontrado } from '../erros';
import { enviarEmail, modelos } from '../email';
import { invalidarCatalogo, invalidarEvento } from '../cache/invalidar';
import { formatarKz } from '@/utilitarios/formatar';
import { eventoTerminado } from './eventos';
import { expirarNaTransaccao, incluirItens } from './pedidos';
import { extrairCodigo } from './ingressos';

type Tx = Prisma.TransactionClient;

/** Regista o dinheiro a devolver de um pedido (à porta, o contacto é o do comprador e não o do organizador). */
export async function criarDevolucao(tx: Tx, pedidoId: string, eventoId: string, montante: number, motivo: string, dividaOrganizador = 0) {
  if (montante <= 0) return;
  const p = await tx.pedido.findUniqueOrThrow({ where: { id: pedidoId }, include: { utilizador: true } });
  await tx.devolucao.create({
    data: {
      pedidoId, eventoId, montante, motivo, dividaOrganizador,
      nome: p.porta ? 'Venda à porta' : p.utilizador.nome,
      email: p.porta ? p.emailComprador : p.utilizador.email,
      contacto: p.porta ? p.contactoComprador : p.utilizador.contacto,
    },
  });
}

/** Anula ingressos (dentro de uma transacção), devolve os lugares e, se pedido, regista os reembolsos. */
export async function anularNaTransaccao(tx: Tx, ids: string[], motivo: string, reembolsar: boolean) {
  const totais = new Map<string, { pedidoId: string; eventoId: string; montante: number; divida: number }>();
  let anulados = 0;
  for (const id of ids) {
    const r = await tx.ingresso.updateMany({ where: { id, anuladoEm: null }, data: { anuladoEm: new Date(), anulacaoMotivo: motivo } });
    if (r.count === 0) continue;
    anulados++;
    const i = await tx.ingresso.findUniqueOrThrow({ where: { id } });
    if (i.origem === 'OFERTA') {
      await tx.$executeRaw`UPDATE "TipoIngresso" SET "oferecidos" = GREATEST("oferecidos" - 1, 0) WHERE "id" = ${i.tipoIngressoId}`;
      continue;
    }
    await tx.$executeRaw`UPDATE "TipoIngresso" SET "vendidos" = GREATEST("vendidos" - 1, 0) WHERE "id" = ${i.tipoIngressoId}`;
    if (!reembolsar || !i.pedidoId) continue;
    const itens = await tx.itemPedido.findMany({ where: { pedidoId: i.pedidoId, tipoIngressoId: i.tipoIngressoId } });
    const item = itens.find((x) => x.devolvidos < x.quantidade);
    if (!item) continue;
    await tx.itemPedido.update({ where: { id: item.id }, data: { devolvidos: { increment: 1 } } });
    const chave = `${i.pedidoId}:${i.eventoId}`;
    const t = totais.get(chave) ?? { pedidoId: i.pedidoId, eventoId: i.eventoId, montante: 0, divida: 0 };
    t.montante += item.precoUnitario;
    // O organizador já recebeu a sua parte deste ingresso.
    if (item.repasseId) t.divida += item.precoUnitario - Math.round((item.precoUnitario * item.comissaoPercentagem) / 100);
    totais.set(chave, t);
  }
  for (const t of totais.values()) await criarDevolucao(tx, t.pedidoId, t.eventoId, t.montante, motivo, t.divida);
  return anulados;
}

/** Destinatários (sem repetições) dos ingressos ainda válidos de um evento. */
export async function emailsDosPortadores(eventoId: string): Promise<{ email: string; nome: string; idPedidos: boolean }[]> {
  const l = await bd.ingresso.findMany({ where: { eventoId, anuladoEm: null }, include: { utilizador: true, pedido: true } });
  const mapa = new Map<string, { email: string; nome: string; idPedidos: boolean }>();
  for (const i of l) {
    const email = i.utilizador?.email ?? i.emailDestinatario ?? i.pedido?.emailComprador;
    if (email) mapa.set(email, { email, nome: i.utilizador?.nome ?? 'participante', idPedidos: !!i.pedidoId });
  }
  return [...mapa.values()];
}

/** Cancela o evento: pára as vendas, anula todos os ingressos, regista os reembolsos e avisa toda a gente. */
export async function cancelarEvento(slug: string, quem: { id: string; papel: string }, motivo: string) {
  const e = await bd.evento.findUnique({ where: { slug }, include: { sessoes: true, dono: true } });
  if (!e || (e.donoId !== quem.id && quem.papel !== 'ADMIN')) throw naoEncontrado('Evento não encontrado.');
  if (e.estado === 'CANCELADO') throw conflito('Este evento já está cancelado.');
  if (eventoTerminado(e.sessoes, e.dataFim ?? e.dataInicio)) throw conflito('Um evento que já terminou não pode ser cancelado.');
  const portadores = await emailsDosPortadores(e.id);

  await bd.$transaction(async (tx) => {
    const r = await tx.evento.updateMany({
      where: { id: e.id, estado: e.estado },
      data: { estado: 'CANCELADO', motivoCancelamento: motivo, vendasEncerradas: true, destaque: false, alteracaoPendente: null as never },
    });
    if (r.count === 0) throw conflito('O evento foi alterado por outra pessoa. Actualize a página.');
    const pendentes = await tx.pedido.findMany({ where: { estado: 'PENDENTE', itens: { some: { tipoIngresso: { eventoId: e.id } } } }, include: incluirItens });
    for (const p of pendentes) await expirarNaTransaccao(tx, p);
    const ids = await tx.ingresso.findMany({ where: { eventoId: e.id, anuladoEm: null }, select: { id: true } });
    await anularNaTransaccao(tx, ids.map((i) => i.id), 'Evento cancelado', true);
  }, { timeout: 60_000 });
  invalidarCatalogo(slug);

  for (const d of [...portadores, { email: e.dono.email, nome: e.dono.nome, idPedidos: false }]) {
    await enviarEmail(d.email, () => modelos.aviso({
      nome: d.nome, assunto: `Evento cancelado: ${e.titulo}`, titulo: 'Evento cancelado',
      linhas: [`O evento «${e.titulo}» foi cancelado.`, `Motivo: ${motivo}.`, 'Os ingressos deixaram de ser válidos. Se pagou por um ingresso, o valor será reembolsado pela nossa equipa.'],
    }));
  }
}

async function meuIngresso(utilizadorId: string, codigo: string) {
  const i = await bd.ingresso.findFirst({
    where: { codigo: extrairCodigo(codigo) ?? '', utilizadorId },
    include: { evento: { include: { sessoes: true } }, pedido: true, utilizador: true },
  });
  if (!i) throw naoEncontrado('Ingresso não encontrado.');
  if (i.anuladoEm) throw conflito('Este ingresso foi anulado.');
  if (i.usadoEm) throw conflito('Este ingresso já foi utilizado.');
  if (eventoTerminado(i.evento.sessoes, i.evento.dataFim ?? i.evento.dataInicio)) throw conflito('O evento já terminou.');
  return i;
}

/** O evento mudou de data ou local depois da compra? Então o comprador pode pedir o dinheiro de volta. */
export const podePedirReembolso = (
  i: { criadoEm: Date; usadoEm: Date | null; anuladoEm: Date | null; utilizadorId: string | null; pedido: { utilizadorId: string } | null },
  alteradoEm: Date | null,
) => !!alteradoEm && i.criadoEm < alteradoEm && !i.usadoEm && !i.anuladoEm && !!i.pedido && i.pedido.utilizadorId === i.utilizadorId;

export async function pedirReembolso(utilizadorId: string, codigo: string) {
  const i = await meuIngresso(utilizadorId, codigo);
  if (!podePedirReembolso(i, i.evento.alteradoEm)) throw conflito('Este ingresso não tem direito a reembolso.');
  const n = await bd.$transaction((tx) => anularNaTransaccao(tx, [i.id], 'Reembolso pedido após alteração do evento', true));
  if (n === 0) throw conflito('Este ingresso foi anulado.');
  invalidarEvento(i.evento.slug);
  await enviarEmail(i.utilizador!.email, () => modelos.aviso({
    nome: i.utilizador!.nome, assunto: `Pedido de reembolso: ${i.evento.titulo}`, titulo: 'Recebemos o seu pedido',
    linhas: [`O ingresso ${i.codigo} foi anulado. Se pagou por ele, o valor será reembolsado pela nossa equipa.`],
  }));
}

/** Anulação pela administração (fraude, reembolso). */
export async function anularIngresso(codigo: string, motivo: string, reembolsar: boolean) {
  const i = await bd.ingresso.findUnique({ where: { codigo: extrairCodigo(codigo) ?? '' }, include: { evento: true, utilizador: true, pedido: true } });
  if (!i) throw naoEncontrado('Ingresso não encontrado.');
  const n = await bd.$transaction((tx) => anularNaTransaccao(tx, [i.id], motivo, reembolsar));
  if (n === 0) throw conflito('Este ingresso foi anulado.');
  invalidarEvento(i.evento.slug);
  const email = i.utilizador?.email ?? i.emailDestinatario ?? i.pedido?.emailComprador;
  if (email) {
    await enviarEmail(email, () => modelos.aviso({
      nome: i.utilizador?.nome ?? 'participante', assunto: `Ingresso anulado: ${i.evento.titulo}`, titulo: 'Ingresso anulado',
      linhas: [`O ingresso ${i.codigo} foi anulado.`, `Motivo: ${motivo}.`, ...(reembolsar && i.pedido && i.pedido.total > 0 ? ['O valor pago será reembolsado pela nossa equipa.'] : [])],
    }));
  }
}

export async function listarDevolucoesDeIngressos() {
  return bd.devolucao.findMany({ include: { evento: { select: { titulo: true } } }, orderBy: [{ reembolsadoEm: { sort: 'asc', nulls: 'first' } }, { criadoEm: 'desc' }], take: 500 });
}

export async function marcarDevolucaoFeita(id: string) {
  const r = await bd.devolucao.updateMany({ where: { id, reembolsadoEm: null }, data: { reembolsadoEm: new Date() } });
  if (r.count === 0) throw conflito('Este pagamento não está a aguardar reembolso.');
  const d = await bd.devolucao.findUniqueOrThrow({ where: { id } });
  if (d.email) await enviarEmail(d.email, () => modelos.reembolsoConcluido({ nome: d.nome, total: d.montante }));
  return formatarKz(d.montante);
}
