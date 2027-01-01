import 'server-only';
import { Prisma } from '@prisma/client';
import { normalizar } from '@/utilitarios/formatar';
import { ordenarSessoes, resumirFormato, resumirSessoes } from '@/utilitarios/sessoes';
import { bd } from '../bd';
import { exigirIbanCerto } from '../validacao/iban';
import { ErroAplicacao, conflito, naoEncontrado } from '../erros';
import { enviarEmail, modelos } from '../email';
import { apagarFicheiros, guardarFicheiros } from '../armazenamento';
import { validarVideosCarregados } from '../armazenamento/directo';
import { invalidarCatalogo } from '../cache/invalidar';
import { agoraEmLuanda } from '../relatorios/formato';
import type { DadosEdicao } from '../validacao/esquemas';
import { emailsDosPortadores } from './anulacoes';
import { FORMATO_PARA_BD, FORMATO_PARA_UI, data, dia, eventoTerminado } from './eventos';

const incluir = {
  tiposIngresso: true, dono: true,
  sessoes: { orderBy: [{ data: 'asc' }, { horaInicio: 'asc' }], include: { categoria: true } },
} satisfies Prisma.EventoInclude;
type EventoBD = Prisma.EventoGetPayload<{ include: typeof incluir }>;
type Quem = { id: string; papel: string };
/** O que fica guardado em `alteracaoPendente`: os dados do formulário e os ficheiros já enviados. */
type Pendente = DadosEdicao & { ficheiros?: { imagem?: string; galeria?: string[] } };

const lerPendente = (e: { alteracaoPendente: unknown }) => (e.alteracaoPendente ?? null) as Pendente | null;
const ficheirosDe = (p: Pendente | null) => [...(p?.ficheiros?.imagem ? [p.ficheiros.imagem] : []), ...(p?.ficheiros?.galeria ?? [])];

async function carregar(slug: string, quem: Quem) {
  const e = await bd.evento.findUnique({ where: { slug }, include: incluir });
  if (!e || (e.donoId !== quem.id && quem.papel !== 'ADMIN')) throw naoEncontrado('Evento não encontrado.');
  return e;
}

/** Valores actuais, no formato do formulário. */
export async function obterEventoParaEditar(slug: string, quem: Quem) {
  const e = await carregar(slug, quem);
  // Com uma alteração à espera, o formulário mostra o que foi pedido, para não se perder ao voltar a guardar.
  const p = lerPendente(e);
  return {
    estado: e.estado, pendente: !!p,
    organizador: e.nomeOrganizador, nome: e.titulo, palavrasChave: e.palavrasChave.join(', '), contacto: e.contactoOrganizador,
    email: e.emailOrganizador, descricao: e.descricao, iban: e.iban, ligacaoAcesso: e.ligacaoAcesso ?? '', imagem: e.imagemPrincipal,
    sessoes: e.sessoes.map((s) => ({ data: dia(s.data), horaInicio: s.horaInicio, horaFim: s.horaFim, local: s.local, categoria: s.categoria.slug, formato: FORMATO_PARA_UI[s.formato] })),
    ingressos: e.tiposIngresso.sort((a, b) => a.preco - b.preco).map((t) => ({
      id: t.id, nome: t.nome, descricao: t.descricao ?? '', lugares: String(t.lugares), preco: String(t.preco), limite: String(t.limiteCompra),
    })),
    ...(p && {
      organizador: p.organizador, nome: p.nome, descricao: p.descricao, sessoes: p.sessoes, ligacaoAcesso: p.ligacaoAcesso ?? '',
      ...(p.ficheiros?.imagem && { imagem: p.ficheiros.imagem }),
      ingressos: p.ingressos.map((t) => ({
        id: t.id ?? '', nome: t.nome, descricao: t.descricao ?? '', lugares: String(t.lugares), preco: String(t.preco), limite: String(t.limiteCompra),
      })),
    }),
  };
}

const chaveSessao = (s: { data: string; horaInicio: string; horaFim: string; local: string; categoria: string; formato: string }) =>
  [s.data, s.horaInicio, s.horaFim, s.local, s.categoria, s.formato].join('|');
const sessoesDe = (e: EventoBD) => e.sessoes.map((s) => ({ data: dia(s.data), horaInicio: s.horaInicio, horaFim: s.horaFim, local: s.local, categoria: s.categoria.slug, formato: FORMATO_PARA_UI[s.formato] }));
const quandoEOnde = (l: { data: string; horaInicio: string; horaFim: string; local: string }[]) =>
  ordenarSessoes(l).map((s) => [s.data, s.horaInicio, s.horaFim, s.local].join('|')).join(';');

/** Alterações ao que o público vê ou ao que foi comprado: título, descrição, organizador, sessões, nomes, preços e tipos. */
function alteracaoImportante(e: EventoBD, d: DadosEdicao) {
  if (d.nome !== e.titulo || d.descricao !== e.descricao || d.organizador !== e.nomeOrganizador) return true;
  if ((d.ligacaoAcesso ?? null) !== e.ligacaoAcesso) return true;
  if (d.ingressos.some((i) => (i.descricao ?? null) !== (e.tiposIngresso.find((x) => x.id === i.id)?.descricao ?? null))) return true;
  if (ordenarSessoes(d.sessoes).map(chaveSessao).join(';') !== ordenarSessoes(sessoesDe(e)).map(chaveSessao).join(';')) return true;
  return d.ingressos.some((i) => {
    const t = e.tiposIngresso.find((x) => x.id === i.id);
    return !t || t.preco !== i.preco || t.nome !== i.nome;
  }) || e.tiposIngresso.some((t) => !d.ingressos.some((i) => i.id === t.id));
}

async function validar(e: EventoBD, d: DadosEdicao) {
  if (e.estado === 'CANCELADO') throw conflito('Um evento cancelado não pode ser editado.');
  if (eventoTerminado(e.sessoes, e.dataFim ?? e.dataInicio)) throw conflito('Um evento que já terminou não pode ser editado.');
  const hoje = agoraEmLuanda().isoData;
  const existentes = new Set(sessoesDe(e).map((s) => `${s.data}|${s.horaInicio}`));
  if (d.sessoes.some((s) => s.data < hoje && !existentes.has(`${s.data}|${s.horaInicio}`))) {
    throw new ErroAplicacao('Há sessões com data que já passou.', 422, { sessoes: 'Há sessões com data que já passou.' });
  }
  const categorias = await bd.categoria.findMany({ where: { slug: { in: d.sessoes.map((s) => s.categoria) } } });
  if (d.sessoes.some((s) => !categorias.some((c) => c.slug === s.categoria))) throw new ErroAplicacao('Categoria inválida numa das sessões.', 422, { sessoes: 'Categoria inválida numa das sessões.' });
  for (const i of d.ingressos) {
    if (i.id && !e.tiposIngresso.some((t) => t.id === i.id)) throw new ErroAplicacao('Um dos tipos de ingresso já não existe.', 422);
    const t = e.tiposIngresso.find((x) => x.id === i.id);
    if (t && i.lugares < t.vendidos + t.oferecidos + t.reservados) {
      const msg = `«${t.nome}» já tem ${t.vendidos + t.oferecidos + t.reservados} lugares ocupados.`;
      throw new ErroAplicacao(msg, 422, { ingressos: msg });
    }
  }
  return new Map(categorias.map((c) => [c.slug, c.id]));
}

/** Grava título, sessões, tipos e preços (a parte que pode precisar de aprovação). */
async function aplicarImportantes(e: EventoBD, d: DadosEdicao, categorias: Map<string, string>) {
  const sessoes = ordenarSessoes(d.sessoes);
  const resumo = resumirSessoes(sessoes);
  const mudouQuandoOuOnde = quandoEOnde(sessoes) !== quandoEOnde(sessoesDe(e));
  const palavras = d.palavrasChave.split(',').map((p) => p.trim()).filter(Boolean).slice(0, 15);
  const haIngressos = mudouQuandoOuOnde && (await bd.ingresso.count({ where: { eventoId: e.id, anuladoEm: null } })) > 0;

  await bd.$transaction(async (tx) => {
    for (const t of e.tiposIngresso.filter((x) => !d.ingressos.some((i) => i.id === x.id))) {
      const usado = (await tx.ingresso.count({ where: { tipoIngressoId: t.id } })) + (await tx.itemPedido.count({ where: { tipoIngressoId: t.id } }));
      if (usado) throw new ErroAplicacao(`Não pode remover «${t.nome}»: já houve pedidos deste tipo.`, 422, { ingressos: `Não pode remover «${t.nome}»: já houve pedidos deste tipo.` });
      await tx.tipoIngresso.delete({ where: { id: t.id } });
    }
    for (const i of d.ingressos) {
      const campos = { nome: i.nome, descricao: i.descricao ?? null, preco: i.preco, lugares: i.lugares, limiteCompra: i.limiteCompra };
      if (!i.id) await tx.tipoIngresso.create({ data: { ...campos, eventoId: e.id } });
      else {
        // Condicional: uma compra em simultâneo não pode deixar a lotação abaixo do ocupado.
        const n = await tx.$executeRaw`UPDATE "TipoIngresso" SET "lugares" = ${i.lugares} WHERE "id" = ${i.id} AND "vendidos" + "oferecidos" + "reservados" <= ${i.lugares}`;
        if (n === 0) throw conflito('Entretanto venderam-se lugares. Actualize a página.');
        await tx.tipoIngresso.update({ where: { id: i.id }, data: campos });
      }
    }
    await tx.sessaoEvento.deleteMany({ where: { eventoId: e.id } });
    await tx.sessaoEvento.createMany({
      data: sessoes.map((s, ordem) => ({
        eventoId: e.id, data: data(s.data), horaInicio: s.horaInicio, horaFim: s.horaFim, local: s.local,
        formato: FORMATO_PARA_BD[s.formato], categoriaId: categorias.get(s.categoria)!, ordem,
      })),
    });
    await tx.evento.update({
      where: { id: e.id },
      data: {
        titulo: d.nome, local: resumo.local, formato: FORMATO_PARA_BD[resumirFormato(sessoes.map((s) => s.formato))],
        dataInicio: data(resumo.dataInicio), dataFim: resumo.dataFim ? data(resumo.dataFim) : null, horario: resumo.horario,
        categoriaId: categorias.get(sessoes[0].categoria)!,
        textoPesquisa: normalizar([d.nome, ...sessoes.map((s) => s.local), d.organizador, ...palavras].join(' ')),
        alteracaoPendente: Prisma.DbNull, ...(haIngressos && { alteradoEm: new Date() }),
      },
    });
  });

  if (haIngressos) {
    for (const p of await emailsDosPortadores(e.id)) {
      await enviarEmail(p.email, () => modelos.aviso({
        nome: p.nome, assunto: `Alteração de data ou local: ${d.nome}`, titulo: 'O evento mudou',
        linhas: [`A data, o horário ou o local de «${d.nome}» foram alterados.`, `Novo local: ${resumo.local}. Nova data: ${resumo.dataInicio}${resumo.dataFim ? ` a ${resumo.dataFim}` : ''}.`, 'O seu ingresso continua válido. Se não puder ir, peça o reembolso em «Meus ingressos».'],
        accao: { rotulo: 'Ver os meus ingressos', caminho: '/meus-ingressos' },
      }));
    }
  }
}

/** Devolve `pendente: true` se as alterações importantes ficaram à espera de aprovação. */
export async function editarEvento(slug: string, quem: Quem, d: DadosEdicao, principal: File | null, galeria: File[]) {
  const e = await carregar(slug, quem);
  const categorias = await validar(e, d);
  const fotos = galeria.filter((f) => f.type.startsWith('image/'));
  const videos = galeria.filter((f) => f.type.startsWith('video/'));
  if (fotos.length > 5 || videos.length + d.videos.length > 2) throw new ErroAplicacao('A galeria aceita no máximo 5 fotos e 2 vídeos.', 422);
  if (principal && !principal.type.startsWith('image/')) throw new ErroAplicacao('A imagem principal tem de ser uma imagem.', 422, { imagem: 'A imagem principal tem de ser uma imagem.' });
  await validarVideosCarregados(d.videos, e.donoId);

  if (d.iban !== e.iban) exigirIbanCerto(d.iban);
  const publicado = e.estado === 'PUBLICADO' || e.estado === 'ARQUIVADO';
  const anterior = lerPendente(e);
  const moderado = publicado && quem.papel !== 'ADMIN';
  // Ficheiros de um pedido anterior, ainda por aprovar, mantêm-se se não forem enviados outros.
  const novaPrincipal = principal ? (await guardarFicheiros([principal]))[0] : (moderado ? anterior?.ficheiros?.imagem ?? null : null);
  const mudaGaleria = galeria.length + d.videos.length > 0;
  const novaGaleria = mudaGaleria ? [...(await guardarFicheiros([...fotos, ...videos])), ...d.videos] : (moderado ? anterior?.ficheiros?.galeria ?? null : null);

  const espera = moderado && (alteracaoImportante(e, d) || !!novaPrincipal || !!novaGaleria);
  try {
    // Contactos, IBAN e palavras-chave entram já; lugares e limites também, se o resto não precisar de aprovação.
    await bd.evento.update({
      where: { id: e.id },
      data: {
        emailOrganizador: d.email, contactoOrganizador: d.contacto, iban: d.iban,
        palavrasChave: d.palavrasChave.split(',').map((p) => p.trim()).filter(Boolean).slice(0, 15),
        ...(!espera && { descricao: d.descricao, nomeOrganizador: d.organizador, ligacaoAcesso: d.ligacaoAcesso ?? null }),
        ...(!espera && novaPrincipal && { imagemPrincipal: novaPrincipal }), ...(!espera && novaGaleria && { galeria: novaGaleria }),
        ...(e.estado === 'RECUSADO' && { estado: 'PENDENTE' as const, motivoRecusa: null }),
      },
    });
    // IBAN novo: é preciso confirmar outra vez o titular antes do próximo pagamento.
    if (d.iban !== e.iban) await bd.utilizador.update({ where: { id: e.donoId }, data: { identidadeVerificadaEm: null } });
    if (espera) {
      for (const i of d.ingressos) {
        const t = e.tiposIngresso.find((x) => x.id === i.id);
        if (t) await bd.$executeRaw`UPDATE "TipoIngresso" SET "lugares" = ${i.lugares}, "limiteCompra" = ${i.limiteCompra} WHERE "id" = ${t.id} AND "vendidos" + "oferecidos" + "reservados" <= ${i.lugares}`;
      }
      const pendente: Pendente = { ...d, ficheiros: { ...(novaPrincipal && { imagem: novaPrincipal }), ...(novaGaleria && { galeria: novaGaleria }) } };
      await bd.evento.update({ where: { id: e.id }, data: { alteracaoPendente: pendente as unknown as Prisma.InputJsonValue } });
    } else {
      await aplicarImportantes(e, d, categorias);
    }
  } catch (erro) {
    const deAntes = new Set(ficheirosDe(anterior));
    await apagarFicheiros([...(novaPrincipal ? [novaPrincipal] : []), ...(novaGaleria ?? [])].filter((u) => !deAntes.has(u) && !e.galeria.includes(u)));
    throw erro;
  }
  // Apaga o que deixou de ser usado: nem está publicado, nem à espera de aprovação.
  const emUso = new Set([
    ...(!espera && novaPrincipal ? [novaPrincipal] : e.imagemPrincipal ? [e.imagemPrincipal] : []),
    ...(!espera && novaGaleria ? novaGaleria : e.galeria),
    ...(espera ? [...(novaPrincipal ? [novaPrincipal] : []), ...(novaGaleria ?? [])] : []),
  ]);
  await apagarFicheiros([...(e.imagemPrincipal ? [e.imagemPrincipal] : []), ...e.galeria, ...ficheirosDe(anterior)].filter((u) => !emUso.has(u)));
  invalidarCatalogo(slug);
  return { pendente: espera };
}

export async function decidirAlteracao(slug: string, aprovar: boolean, motivo?: string) {
  const e = await bd.evento.findUnique({ where: { slug }, include: incluir });
  if (!e) throw naoEncontrado('Evento não encontrado.');
  if (!e.alteracaoPendente) throw conflito('Este evento não tem alterações por aprovar.');
  const d = lerPendente(e)!;
  if (aprovar) {
    const { imagem, galeria } = d.ficheiros ?? {};
    await aplicarImportantes(e, d, await validar(e, d));
    await bd.evento.update({
      where: { id: e.id },
      data: { descricao: d.descricao, nomeOrganizador: d.organizador, ligacaoAcesso: d.ligacaoAcesso ?? null, ...(imagem && { imagemPrincipal: imagem }), ...(galeria && { galeria }) },
    });
    await apagarFicheiros([...(imagem && e.imagemPrincipal ? [e.imagemPrincipal] : []), ...(galeria ? e.galeria.filter((u) => !galeria.includes(u)) : [])]);
  } else {
    await bd.evento.update({ where: { id: e.id }, data: { alteracaoPendente: Prisma.DbNull } });
    await apagarFicheiros(ficheirosDe(d).filter((u) => !e.galeria.includes(u)));
  }
  invalidarCatalogo(slug);
  await enviarEmail(e.dono.email, () => modelos.aviso({
    nome: e.dono.nome, assunto: aprovar ? `Alterações aprovadas: ${e.titulo}` : `Alterações não aprovadas: ${e.titulo}`,
    titulo: aprovar ? 'As alterações já estão publicadas' : 'As alterações não foram aprovadas',
    linhas: aprovar ? [`As alterações a «${e.titulo}» foram aprovadas.`] : [`O evento «${e.titulo}» mantém-se como estava.`, `Motivo: ${motivo ?? 'não indicado'}.`],
    accao: { rotulo: 'Gerir o evento', caminho: `/vender/gerir/${e.slug}` },
  }));
}

export async function listarAlteracoesPendentes() {
  const l = await bd.evento.findMany({ where: { alteracaoPendente: { not: Prisma.DbNull } }, include: incluir, orderBy: { criadoEm: 'desc' } });
  // Um «null» guardado como JSON escapa ao filtro da base de dados e faria cair toda a página.
  return l.filter((e) => e.alteracaoPendente !== null).map((e) => {
    const d = lerPendente(e)!;
    const texto = (titulo: string, sessoes: DadosEdicao['sessoes'], tipos: { nome: string; preco: number }[]) => [
      titulo, ...ordenarSessoes(sessoes).map((s) => `${s.data} ${s.horaInicio}-${s.horaFim} · ${s.local} · ${s.formato}`), ...tipos.map((t) => `${t.nome}: ${t.preco} Kz`),
    ];
    return {
      slug: e.slug, titulo: e.titulo, dono: e.dono.nome, antes: texto(e.titulo, sessoesDe(e), e.tiposIngresso), depois: texto(d.nome, d.sessoes, d.ingressos),
      descricao: d.descricao !== e.descricao ? { antes: e.descricao, depois: d.descricao } : null,
      ligacao: (d.ligacaoAcesso ?? null) !== e.ligacaoAcesso ? d.ligacaoAcesso ?? '' : null,
      organizador: d.organizador !== e.nomeOrganizador ? { antes: e.nomeOrganizador, depois: d.organizador } : null,
      ficheiros: ficheirosDe(d).filter((u) => u !== e.imagemPrincipal && !e.galeria.includes(u)),
    };
  });
}

/**
 * Corrigir o IBAN, mesmo depois de o evento terminar (é quando o dinheiro é transferido).
 * O titular tem de voltar a ser verificado e o organizador é avisado.
 */
export async function alterarIban(slug: string, quem: Quem, iban: string) {
  const e = await carregar(slug, quem);
  if (iban === e.iban) throw conflito('Este já é o IBAN do evento.');
  exigirIbanCerto(iban);
  await bd.$transaction([
    bd.evento.update({ where: { id: e.id }, data: { iban } }),
    bd.utilizador.update({ where: { id: e.donoId }, data: { identidadeVerificadaEm: null } }),
  ]);
  await enviarEmail(e.dono.email, () => modelos.aviso({
    nome: e.dono.nome, assunto: `IBAN alterado: ${e.titulo}`, titulo: 'O IBAN foi alterado',
    linhas: [`O IBAN que recebe as vendas de «${e.titulo}» foi alterado.`, 'Se não foi você, mude já a palavra-passe e contacte a Billet.'],
  }));
}
