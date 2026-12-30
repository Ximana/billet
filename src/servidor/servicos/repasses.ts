import 'server-only';
import { bd } from '../bd';
import { conflito, naoEncontrado } from '../erros';
import { enviarEmail, modelos } from '../email';
import { formatarKz } from '@/utilitarios/formatar';
import { eventoTerminado } from './eventos';

interface Item { devolvidos?: number; quantidade: number; precoUnitario: number; comissaoPercentagem: number }

export function somar(itens: Item[]) {
  let bruto = 0, comissao = 0;
  for (const i of itens) {
    const valor = (i.quantidade - (i.devolvidos ?? 0)) * i.precoUnitario;
    bruto += valor;
    comissao += Math.round((valor * i.comissaoPercentagem) / 100);
  }
  return { bruto, comissao, liquido: bruto - comissao };
}

/**
 * Itens pagos e ainda não transferidos. Com um fornecedor real, as vendas feitas com o simulado
 * (demonstração) ficam de fora: nunca entrou dinheiro por elas.
 */
const porRepassar = () => ({
  repasseId: null, precoUnitario: { gt: 0 },
  pedido: {
    estado: 'PAGO' as const,
    ...((process.env.PAGAMENTOS_FORNECEDOR ?? 'simulado') !== 'simulado' && { pagamentos: { none: { referenciaExterna: { startsWith: 'SIM-' } } } }),
  },
});

const incluirEvento = () => ({
  dono: true, sessoes: true,
  repasses: { orderBy: { pagoEm: 'desc' as const } },
  tiposIngresso: { include: { itens: { where: porRepassar() } } },
});

async function carregar(where: { id?: string; donoId?: string; slug?: string }) {
  const eventos = await bd.evento.findMany({
    where: { ...where, OR: [{ repasses: { some: {} } }, { tiposIngresso: { some: { itens: { some: porRepassar() } } } }] },
    include: incluirEvento(), orderBy: { dataInicio: 'asc' },
  });
  const contas = eventos.map((e) => ({
    eventoId: e.id, slug: e.slug, titulo: e.titulo, iban: e.iban,
    terminado: eventoTerminado(e.sessoes, e.dataFim ?? e.dataInicio),
    organizador: { id: e.dono.id, nome: e.dono.nome, email: e.dono.email, verificado: !!e.dono.identidadeVerificadaEm },
    porPagar: somar(e.tiposIngresso.flatMap((t) => t.itens)),
    pagos: e.repasses.map((r) => ({ id: r.id, bruto: r.bruto, comissao: r.comissao, liquido: r.liquido, comprovativo: r.comprovativo, pagoEm: r.pagoEm.toISOString() })),
  }));
  // Vendas totalmente devolvidas não deixam nada por pagar.
  return contas.filter((c) => c.porPagar.bruto > 0 || c.pagos.length > 0);
}

export type ContaEvento = Awaited<ReturnType<typeof carregar>>[number];

export const listarContasEventos = () => carregar({});
export const obterContaEvento = async (slug: string): Promise<ContaEvento | null> => (await carregar({ slug }))[0] ?? null;

export async function verificarIdentidade(utilizadorId: string) {
  const r = await bd.utilizador.updateMany({ where: { id: utilizadorId }, data: { identidadeVerificadaEm: new Date() } });
  if (r.count === 0) throw naoEncontrado('Utilizador não encontrado.');
}

/** Regista a transferência (feita fora da plataforma) de tudo o que está por pagar num evento terminado. */
export async function registarRepasse(eventoId: string, comprovativo: string, valorEsperado: number) {
  const evento = await bd.evento.findUnique({ where: { id: eventoId }, include: { dono: true, sessoes: true } });
  if (!evento) throw naoEncontrado('Evento não encontrado.');
  if (!eventoTerminado(evento.sessoes, evento.dataFim ?? evento.dataInicio)) throw conflito('Só pode repassar depois de o evento terminar.');
  if (!evento.dono.identidadeVerificadaEm) throw conflito('Verifique primeiro a identidade do organizador.');

  const repasse = await bd.$transaction(async (tx) => {
    // Impede dois registos simultâneos do mesmo evento.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${eventoId}))`;
    const itens = await tx.itemPedido.findMany({ where: { ...porRepassar(), tipoIngresso: { eventoId } } });
    const v = somar(itens);
    if (v.bruto === 0) throw conflito('Não há valores por repassar neste evento.');
    // O administrador transferiu o valor que viu no ecrã: tem de ser o mesmo que se vai registar.
    if (v.liquido !== valorEsperado) throw conflito('Os valores mudaram entretanto. Actualize a página.');
    const criado = await tx.repasse.create({ data: { eventoId, organizadorId: evento.donoId, ...v, iban: evento.iban, comprovativo } });
    await tx.itemPedido.updateMany({ where: { id: { in: itens.map((i) => i.id) } }, data: { repasseId: criado.id } });
    return criado;
  });

  await enviarEmail(evento.dono.email, () => modelos.aviso({
    nome: evento.dono.nome, assunto: `Pagamento enviado: ${evento.titulo}`, titulo: 'O valor das vendas foi transferido',
    linhas: [`Transferimos ${formatarKz(repasse.liquido)} referentes a «${evento.titulo}» (vendas de ${formatarKz(repasse.bruto)} menos ${formatarKz(repasse.comissao)} de comissão da Billet).`, `Comprovativo: ${comprovativo}`],
  }));
  return { id: repasse.id };
}
