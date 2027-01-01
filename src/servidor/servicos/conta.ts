import { Prisma } from '@prisma/client';
import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { bd } from '../bd';
import { ErroAplicacao, conflito } from '../erros';
import { gerarHash, verificarPalavraPasse } from '../autenticacao/palavraPasse';
import { enviarEmail, ligacao, modelos } from '../email';
import { invalidarCatalogo } from '../cache/invalidar';
import { agoraEmLuanda } from '../relatorios/formato';
import { listarContasEventos } from './repasses';

const hash = (t: string) => createHash('sha256').update(t).digest('hex');
const hoje = () => new Date(`${agoraEmLuanda().isoData}T00:00:00Z`);

async function exigirPalavraPasse(id: string, palavraPasse: string) {
  const u = await bd.utilizador.findUniqueOrThrow({ where: { id } });
  if (!(await verificarPalavraPasse(palavraPasse, u.palavraPasseHash))) {
    throw new ErroAplicacao('Palavra-passe incorrecta.', 422, { actual: 'Palavra-passe incorrecta.' });
  }
  return u;
}

export const actualizarPerfil = (id: string, d: { nome: string; contacto: string; idioma: string }) =>
  bd.utilizador.update({ where: { id }, data: d });

/** Termina as outras sessões; quem chama volta a iniciar a sua. */
export async function alterarPalavraPasse(id: string, actual: string, nova: string) {
  await exigirPalavraPasse(id, actual);
  await bd.utilizador.update({ where: { id }, data: { palavraPasseHash: await gerarHash(nova), sessoesDesde: new Date() } });
}

export async function pedirAlteracaoEmail(id: string, novoEmail: string, palavraPasse: string) {
  const u = await exigirPalavraPasse(id, palavraPasse);
  if (novoEmail === u.email) throw conflito('Este já é o seu email.');
  if (await bd.utilizador.findUnique({ where: { email: novoEmail } })) throw conflito('Este email já está registado.');
  const token = randomBytes(32).toString('base64url');
  await bd.alteracaoEmail.deleteMany({ where: { utilizadorId: id } });
  await bd.alteracaoEmail.create({ data: { utilizadorId: id, novoEmail, tokenHash: hash(token), expiraEm: new Date(Date.now() + 3_600_000) } });
  await enviarEmail(novoEmail, () => modelos.aviso({
    nome: u.nome, assunto: 'Confirme o seu novo email', titulo: 'Confirme o seu novo email',
    linhas: ['Pediu para passar a usar este endereço na Billet. A ligação é válida durante 1 hora.'],
    accao: { rotulo: 'Confirmar email', caminho: `/confirmar-email?token=${token}` },
  }));
  await enviarEmail(u.email, () => modelos.aviso({
    nome: u.nome, assunto: 'Pedido de alteração de email', titulo: 'Pedido de alteração de email',
    linhas: [`Foi pedido que a sua conta passe a usar ${novoEmail}.`, 'Se não foi você, mude já a sua palavra-passe.'],
  }));
}

export async function confirmarAlteracaoEmail(token: string) {
  const a = await bd.alteracaoEmail.findUnique({ where: { tokenHash: hash(token) } });
  const invalido = () => new ErroAplicacao('Esta ligação é inválida ou expirou. Peça uma nova.', 400);
  if (!a || a.usadoEm || a.expiraEm < new Date()) throw invalido();
  if (await bd.utilizador.findUnique({ where: { email: a.novoEmail } })) throw conflito('Este email já está registado.');
  await bd.$transaction(async (tx) => {
    const r = await tx.alteracaoEmail.updateMany({ where: { id: a.id, usadoEm: null }, data: { usadoEm: new Date() } });
    if (r.count === 0) throw invalido();
    await tx.utilizador.update({ where: { id: a.utilizadorId }, data: { email: a.novoEmail, emailVerificadoEm: new Date() } });
    await tx.ingresso.updateMany({ where: { utilizadorId: null, emailDestinatario: a.novoEmail }, data: { utilizadorId: a.utilizadorId, emailDestinatario: null } });
  });
}

export async function historicoPedidos(id: string) {
  const l = await bd.pedido.findMany({
    where: { utilizadorId: id, porta: false, estado: { not: 'EXPIRADO' } }, orderBy: { criadoEm: 'desc' }, take: 100,
    include: {
      itens: { include: { tipoIngresso: { include: { evento: { select: { titulo: true } } } } } },
      pagamentos: { where: { estado: 'PENDENTE', metodo: 'REFERENCIA', expiraEm: { gt: new Date() } }, orderBy: { criadoEm: 'desc' }, take: 1 },
    },
  });
  return l.map((p) => ({
    id: p.id, estado: p.estado, total: p.total, criadoEm: p.criadoEm.toISOString(),
    itens: p.itens.map((i) => `${i.quantidade}× ${i.tipoIngresso.nome} — ${i.tipoIngresso.evento.titulo}`),
    porPagar: p.estado === 'PENDENTE' && p.pagamentos[0]?.referencia
      ? { entidade: p.pagamentos[0].entidade ?? '', referencia: p.pagamentos[0].referencia, ate: p.pagamentos[0].expiraEm.toISOString() }
      : null,
  }));
}

/** Cópia dos dados pessoais (sem palavra-passe nem códigos de acesso). */
export async function exportarDados(id: string) {
  const u = await bd.utilizador.findUniqueOrThrow({
    where: { id },
    select: { nome: true, email: true, contacto: true, idioma: true, criadoEm: true, emailVerificadoEm: true, termosVersao: true, termosAceitesEm: true, favoritos: true, carrinho: true },
  });
  const [pedidos, ingressos, eventos, campanhas, espacos, influenciador] = await Promise.all([
    historicoPedidos(id),
    bd.ingresso.findMany({ where: { utilizadorId: id }, select: { codigo: true, origem: true, criadoEm: true, usadoEm: true, anuladoEm: true, evento: { select: { titulo: true } } } }),
    bd.evento.findMany({ where: { donoId: id }, select: { titulo: true, estado: true, dataInicio: true, iban: true, nomeOrganizador: true, emailOrganizador: true, contactoOrganizador: true } }),
    bd.campanha.findMany({ where: { donoId: id }, select: { titulo: true, estado: true, criadoEm: true } }),
    bd.espaco.findMany({ where: { donoId: id }, select: { nome: true, estado: true, contacto: true, email: true } }),
    bd.influenciador.findUnique({ where: { utilizadorId: id }, select: { nomeArtistico: true, cidade: true, descricao: true, seguidores: true } }),
  ]);
  return { conta: u, pedidos, ingressos, eventos, campanhas, espacos, influenciador };
}

/** Anonimiza a conta. Os registos de vendas ficam (obrigação contabilística), sem dados de contacto. */
export async function eliminarConta(id: string, palavraPasse: string) {
  const u = await exigirPalavraPasse(id, palavraPasse);
  if (u.papel === 'ADMIN') throw conflito('Uma conta de administrador não pode ser eliminada aqui.');
  const futuro = { OR: [{ dataFim: { gte: hoje() } }, { dataFim: null, dataInicio: { gte: hoje() } }] };
  const [eventos, ingressos, reembolsos, campanhas, contas] = await Promise.all([
    bd.evento.count({ where: { donoId: id, estado: { in: ['PENDENTE', 'PUBLICADO'] }, ...futuro } }),
    bd.ingresso.count({ where: { utilizadorId: id, anuladoEm: null, usadoEm: null, evento: { estado: { not: 'CANCELADO' }, ...futuro } } }),
    bd.devolucao.count({ where: { reembolsadoEm: null, pedido: { utilizadorId: id } } }),
    bd.campanha.count({ where: { donoId: id, estado: { in: ['EM_ANALISE', 'ACTIVA'] }, dataFim: { gte: hoje() } } }),
    listarContasEventos(),
  ]);
  if (eventos) throw conflito('Tem eventos por realizar. Cancele-os ou espere que terminem.');
  if (ingressos) throw conflito('Tem ingressos para eventos que ainda não aconteceram.');
  if (reembolsos) throw conflito('Tem reembolsos por receber.');
  if (campanhas) throw conflito('Tem campanhas de publicidade a decorrer.');
  if (contas.some((c) => c.organizador.id === id && c.porPagar.liquido > 0)) throw conflito('Tem valores de vendas por receber.');

  const cachesPorReceber = await bd.proposta.count({ where: { estado: 'PAGA', repassadoEm: null, influenciador: { utilizadorId: id } } });
  if (cachesPorReceber) throw conflito('Tem cachês por receber.');

  const publicados = await bd.evento.findMany({ where: { donoId: id, estado: 'PUBLICADO' }, select: { slug: true } });
  await bd.$transaction([
    bd.evento.updateMany({ where: { donoId: id, estado: { in: ['PUBLICADO', 'PENDENTE'] } }, data: { estado: 'ARQUIVADO', destaque: false } }),
    bd.evento.updateMany({ where: { donoId: id }, data: { emailOrganizador: '', contactoOrganizador: '' } }),
    bd.campanha.updateMany({ where: { donoId: id }, data: { emailOrganizador: '', contactoOrganizador: '' } }),
    bd.espaco.updateMany({ where: { donoId: id }, data: { estado: 'ARQUIVADO', contacto: '', email: '' } }),
    bd.influenciador.updateMany({ where: { utilizadorId: id }, data: { estado: 'SUSPENSO', nomeArtistico: 'Conta eliminada', descricao: '', instagram: null, tiktok: null, youtube: null, facebook: null, foto: null } }),
    bd.verificacaoEmail.deleteMany({ where: { utilizadorId: id } }),
    bd.redefinicaoPalavraPasse.deleteMany({ where: { utilizadorId: id } }),
    bd.alteracaoEmail.deleteMany({ where: { utilizadorId: id } }),
    bd.email.deleteMany({ where: { para: u.email } }),
    bd.utilizador.update({
      where: { id },
      data: {
        nome: 'Conta eliminada', favoritos: [], carrinho: Prisma.DbNull, email: `eliminada-${id}@billet.invalid`, contacto: null, emailVerificadoEm: null,
        palavraPasseHash: await gerarHash(randomBytes(32).toString('base64url')), sessoesDesde: new Date(), eliminadoEm: new Date(),
      },
    }),
  ]);
  publicados.forEach((e) => invalidarCatalogo(e.slug));
}
