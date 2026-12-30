import 'server-only';
import bcrypt from 'bcryptjs';
import { TERMOS_REVISTOS } from '@/config/empresa';
import { CONTAS_TESTE, PALAVRA_PASSE_ADMIN, PALAVRA_PASSE_TESTE } from '../../../scripts/contas-teste';
import { cloudinaryConfigurado } from '../armazenamento/configuracao';
import { bd } from '../bd';
import { organizadoresPiloto } from '../piloto';
import { verificarSaude } from '../saude';

export interface Verificacao { titulo: string; estado: 'ok' | 'aviso' | 'falha'; detalhe: string }

/** Contas de demonstração e de teste, com as palavras-passe que estão escritas no repositório. */
const PUBLICADAS = new Map<string, string>([
  ...['admin', 'paulo', 'ana.star', 'kiala.tv', 'lu.sabores'].map((n) => [`${n}@billetangola.ao`, 'Billet#2027'] as const),
  ...Object.entries(CONTAS_TESTE).map(([chave, c]) => [c.email, chave === 'admin' ? PALAVRA_PASSE_ADMIN : PALAVRA_PASSE_TESTE] as const),
]);
/** A semente dá este IBAN fictício a todos os eventos de demonstração. */
const IBAN_DA_SEMENTE = 'AO06000000000000000000000';

const v = (titulo: string, bem: boolean, seBem: string, seMal: string, gravidade: 'aviso' | 'falha' = 'falha'): Verificacao =>
  ({ titulo, estado: bem ? 'ok' : gravidade, detalhe: bem ? seBem : seMal });

/** O que ainda falta para abrir ao público, lido da configuração e da base de dados deste ambiente. */
export async function verificarProntidao(): Promise<Verificacao[]> {
  const env = process.env;
  const [saude, contas, eventosDemo] = await Promise.all([
    verificarSaude(),
    bd.utilizador.findMany({ where: { email: { in: [...PUBLICADAS.keys()] } }, select: { email: true, palavraPasseHash: true } }),
    bd.evento.count({ where: { estado: 'PUBLICADO', iban: IBAN_DA_SEMENTE } }),
  ]);
  const expostas = (await Promise.all(contas.map((c) => bcrypt.compare(PUBLICADAS.get(c.email)!, c.palavraPasseHash)))).filter(Boolean).length;
  const pagamentosReais = (env.PAGAMENTOS_FORNECEDOR ?? 'simulado') !== 'simulado';

  return [
    v('Pagamentos reais', pagamentosReais, 'Fornecedor real configurado.', 'Os pagamentos são simulados: não se cobra dinheiro.'),
    v('Endereço do site', !!env.APP_URL?.startsWith('https://') && !env.APP_URL.includes('localhost'), 'APP_URL usa HTTPS.', 'APP_URL tem de ser o endereço público com HTTPS.'),
    v('Envio de emails', !!env.SMTP_HOST && !!env.EMAIL_REMETENTE, 'SMTP e remetente definidos.', 'Falta SMTP_HOST ou EMAIL_REMETENTE.'),
    v('Imagens', cloudinaryConfigurado(), 'Cloudinary configurado.', 'Cloudinary não configurado.'),
    v('Tarefas agendadas', !!env.CRON_SEGREDO && saude.manutencao === 'ok', 'Correram há pouco tempo.', 'Não correm há mais de 15 minutos, ou falta CRON_SEGREDO.'),
    v('Alertas de erro', !!env.ALERTAS_EMAIL, 'ALERTAS_EMAIL definido.', 'Sem ALERTAS_EMAIL não há aviso de erros.', 'aviso'),
    v('Apoio ao cliente', !!env.NEXT_PUBLIC_CONTACTO_EMAIL && !!env.SUPORTE_RESPONSAVEL, 'Contacto e responsável definidos.', 'Defina NEXT_PUBLIC_CONTACTO_EMAIL e SUPORTE_RESPONSAVEL.'),
    v('Dados da empresa', !!env.NEXT_PUBLIC_EMPRESA_NOME && !!env.NEXT_PUBLIC_EMPRESA_NIF, 'Nome e NIF definidos.', 'Falta o nome ou o NIF da empresa.'),
    v('Páginas legais', TERMOS_REVISTOS, 'Marcadas como revistas.', 'Ainda não foram marcadas como revistas por um jurista.'),
    v('Palavra-passe publicada', expostas === 0, 'Nenhuma conta de demonstração a usa.', 'Há contas de demonstração com a palavra-passe que esteve publicada. Mude-a.'),
    v('Eventos de demonstração', eventosDemo === 0, 'Nenhum publicado.', 'Há eventos de demonstração publicados. Com pagamentos reais, podem ser comprados.', 'aviso'),
    v('Registo de eventos', organizadoresPiloto().length === 0, 'Aberto a todos.', 'Fase piloto: só as contas convidadas criam eventos.', 'aviso'),
  ];
}

export interface Indicador { titulo: string; valor: number; atencao: boolean; ligacao?: string }

/** Números para acompanhar durante o evento piloto. */
export async function acompanhamento(agora = new Date()): Promise<Indicador[]> {
  const ontem = new Date(agora.getTime() - 24 * 60 * 60_000);
  const dezMinutos = new Date(agora.getTime() - 10 * 60_000);
  const [pagos, falhados, presos, vencidos, pedidos, devolver, devolucoes] = await Promise.all([
    bd.pagamento.count({ where: { estado: 'CONFIRMADO', confirmadoEm: { gte: ontem } } }),
    bd.email.count({ where: { estado: 'FALHADO' } }),
    bd.email.count({ where: { estado: { in: ['PENDENTE', 'A_ENVIAR'] }, criadoEm: { lt: dezMinutos } } }),
    bd.pagamento.count({ where: { estado: 'PENDENTE', expiraEm: { lt: dezMinutos } } }),
    bd.pedido.count({ where: { estado: 'REEMBOLSAR' } }),
    bd.pagamento.count({ where: { reembolsoPedidoEm: { not: null }, reembolsadoEm: null } }),
    bd.devolucao.count({ where: { reembolsadoEm: null } }),
  ]);
  const reembolsos = pedidos + devolver + devolucoes;
  return [
    { titulo: 'Pagamentos confirmados (24 h)', valor: pagos, atencao: false },
    { titulo: 'Emails falhados', valor: falhados, atencao: falhados > 0, ligacao: '/administracao/emails' },
    { titulo: 'Emails parados há mais de 10 minutos', valor: presos, atencao: presos > 0, ligacao: '/administracao/emails' },
    { titulo: 'Pagamentos por reconciliar', valor: vencidos, atencao: vencidos > 0 },
    { titulo: 'Reembolsos por fazer', valor: reembolsos, atencao: reembolsos > 0, ligacao: '/administracao/reembolsos' },
  ];
}
