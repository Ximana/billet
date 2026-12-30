/**
 * Cria o administrador, empresas, clientes e cenários para testar o site num computador local.
 *   npm run dados:teste
 * Pode voltar a correr: repõe as palavras-passe e actualiza as datas dos eventos, sem apagar o que testou.
 */
import { PrismaClient, type Formato } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { categoriasDemo } from '../prisma/dados-categorias';
import { normalizar } from '../src/utilitarios/formatar';
import { CONTAS_TESTE, PALAVRA_PASSE_ADMIN, PALAVRA_PASSE_TESTE } from './contas-teste';

function exigirBaseLocal() {
  const url = process.env.DATABASE_URL;
  const anfitriao = url ? new URL(url).hostname : '';
  if (process.env.NODE_ENV === 'production' || !['localhost', '127.0.0.1'].includes(anfitriao)) {
    throw new Error(`Recusado: «${anfitriao || 'sem DATABASE_URL'}» não é uma base de dados local. Para criar o administrador online use «npm run conta -- criar-admin o-seu-email».`);
  }
}

const bd = new PrismaClient();
const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Luanda' }).format(new Date());
const dia = (n: number) => new Date(new Date(`${hoje}T00:00:00Z`).getTime() + n * 86_400_000);
const FOTO = (nome: string) => `/imagens/eventos/${nome}.jpg`;
const IBAN = (n: number) => `AO06000600000${String(n).padStart(12, '0')}`;

type Chave = keyof typeof CONTAS_TESTE;
interface Cenario {
  slug: string; titulo: string; empresa: 'kianda' | 'mwangope' | 'benguela'; dias: number[]; categoria: string; local: string;
  formato?: Formato; horas?: [string, string]; estado?: 'PENDENTE' | 'PUBLICADO'; destaque?: boolean; foto: string; descricao: string;
  tipos: { nome: string; preco: number; lugares: number; limite?: number }[];
}

const EVENTOS: Cenario[] = [
  { slug: 'teste-noite-semba', titulo: 'Noite de Semba (hoje)', empresa: 'kianda', dias: [0], categoria: 'concertos', local: 'Morro Bento, Luanda', horas: ['00:00', '23:59'], destaque: true, foto: 'concerto-toto-st',
    descricao: 'Evento de teste a decorrer hoje, para validar entradas e vender à porta.', tipos: [{ nome: 'Normal', preco: 5000, lugares: 200 }, { nome: 'VIP', preco: 15000, lugares: 50, limite: 4 }] },
  { slug: 'teste-summit-benguela', titulo: 'Summit de Negócios (3 dias)', empresa: 'benguela', dias: [30, 31, 32], categoria: 'conferencias-e-workshops', local: 'Benguela', horas: ['09:00', '17:00'], destaque: true, foto: 'business-summit',
    descricao: 'Evento de teste com três sessões e três tipos de ingresso. O tipo «Lugar limitado» só tem 3 lugares.', tipos: [{ nome: 'Normal', preco: 30000, lugares: 300 }, { nome: 'Estudante', preco: 10000, lugares: 100, limite: 2 }, { nome: 'Lugar limitado', preco: 50000, lugares: 3 }] },
  { slug: 'teste-corrida-gratuita', titulo: 'Corrida Solidária (gratuita)', empresa: 'mwangope', dias: [10], categoria: 'desporto', local: 'Marginal de Luanda', horas: ['07:00', '11:00'], foto: 'running-gsc',
    descricao: 'Evento de teste gratuito: os ingressos são emitidos sem pagamento.', tipos: [{ nome: 'Inscrição', preco: 0, lugares: 500, limite: 2 }] },
  { slug: 'teste-workshop-online', titulo: 'Workshop Online de Fotografia', empresa: 'mwangope', dias: [15], categoria: 'conferencias-e-workshops', local: 'Online', formato: 'ONLINE', horas: ['18:00', '20:00'], foto: 'fin-summit',
    descricao: 'Evento de teste em formato online.', tipos: [{ nome: 'Acesso', preco: 3000, lugares: 100 }] },
  { slug: 'teste-festival-pendente', titulo: 'Festival por Aprovar', empresa: 'mwangope', dias: [45], categoria: 'festivais', local: 'Ilha de Luanda', estado: 'PENDENTE', foto: 'brunch-mangais',
    descricao: 'Evento de teste à espera da aprovação do administrador.', tipos: [{ nome: 'Normal', preco: 8000, lugares: 1000 }] },
  { slug: 'teste-feira-terminada', titulo: 'Feira de Sabores (terminada)', empresa: 'kianda', dias: [-3], categoria: 'gastronomia', local: 'Talatona, Luanda', horas: ['10:00', '18:00'], foto: 'brunch-mangais',
    descricao: 'Evento de teste já terminado e com vendas pagas, para testar o repasse ao organizador.', tipos: [{ nome: 'Entrada', preco: 4000, lugares: 100 }] },
];

/** Ingressos já comprados, para testar a entrada, a transferência, a anulação e o repasse. */
const COMPRAS = [
  { evento: 'teste-noite-semba', tipo: 'Normal', cliente: 'ana' as Chave, codigos: ['BLT-TESTE00001', 'BLT-TESTE00002'] },
  { evento: 'teste-summit-benguela', tipo: 'Normal', cliente: 'bruno' as Chave, codigos: ['BLT-TESTE00003'] },
  { evento: 'teste-feira-terminada', tipo: 'Entrada', cliente: 'ana' as Chave, codigos: ['BLT-TESTE00004', 'BLT-TESTE00005', 'BLT-TESTE00006'] },
];

async function principal() {
  exigirBaseLocal();

  const categorias = new Map<string, { id: string; gradiente: string }>();
  for (const [ordem, c] of categoriasDemo.entries()) {
    const r = await bd.categoria.upsert({ where: { slug: c.slug }, update: {}, create: { slug: c.slug, nome: c.nome, gradiente: c.gradiente, ordem } });
    categorias.set(c.slug, r);
  }
  const categoria = (slug: string) => categorias.get(slug) ?? [...categorias.values()][0];

  const hashAdmin = await bcrypt.hash(PALAVRA_PASSE_ADMIN, 12);
  const hash = await bcrypt.hash(PALAVRA_PASSE_TESTE, 12);
  const contas = {} as Record<Chave, { id: string }>;
  for (const [chave, c] of Object.entries(CONTAS_TESTE) as [Chave, (typeof CONTAS_TESTE)[Chave]][]) {
    const dados = {
      nome: c.nome, contacto: c.contacto, palavraPasseHash: chave === 'admin' ? hashAdmin : hash, papel: chave === 'admin' ? ('ADMIN' as const) : ('UTILIZADOR' as const),
      emailVerificadoEm: chave === 'novo' ? null : new Date(),
      // A Mwangope fica por confirmar, para testar a confirmação de identidade antes do repasse.
      identidadeVerificadaEm: chave === 'kianda' || chave === 'benguela' ? new Date() : null,
    };
    contas[chave] = await bd.utilizador.upsert({ where: { email: c.email }, update: dados, create: { email: c.email, ...dados } });
  }

  for (const [n, e] of EVENTOS.entries()) {
    const empresa = CONTAS_TESTE[e.empresa];
    const [inicio, fim] = e.horas ?? ['18:00', '23:00'];
    const formato = e.formato ?? 'PRESENCIAL';
    const categoriaId = categoria(e.categoria).id;
    const sessoes = e.dias.map((d, ordem) => ({ data: dia(d), horaInicio: inicio, horaFim: fim, local: e.local, formato, categoriaId, ordem }));
    const datas = { dataInicio: sessoes[0].data, dataFim: sessoes.length > 1 ? sessoes[sessoes.length - 1].data : null };
    const existente = await bd.evento.findUnique({ where: { slug: e.slug } });
    if (existente) {
      await bd.evento.update({ where: { id: existente.id }, data: { ...datas, sessoes: { deleteMany: {}, create: sessoes } } });
      continue;
    }
    await bd.evento.create({
      data: {
        slug: e.slug, titulo: e.titulo, local: e.local, formato, ...datas, horario: `${inicio.replace(':', 'h')} - ${fim.replace(':', 'h')}`,
        descricao: e.descricao, palavrasChave: ['teste'], textoPesquisa: normalizar(`${e.titulo} ${e.local} ${empresa.nome} teste`),
        gradiente: categoria(e.categoria).gradiente, imagemPrincipal: FOTO(e.foto), nomeOrganizador: empresa.nome, emailOrganizador: empresa.email,
        contactoOrganizador: empresa.contacto, iban: IBAN(n + 1), estado: e.estado ?? 'PUBLICADO', destaque: !!e.destaque,
        categoriaId, donoId: contas[e.empresa].id, sessoes: { create: sessoes },
        tiposIngresso: { create: e.tipos.map((t) => ({ nome: t.nome, preco: t.preco, lugares: t.lugares, limiteCompra: t.limite ?? 10 })) },
      },
    });
  }

  for (const c of COMPRAS) {
    if (await bd.ingresso.findUnique({ where: { codigo: c.codigos[0] } })) continue;
    const tipo = await bd.tipoIngresso.findFirstOrThrow({ where: { nome: c.tipo, evento: { slug: c.evento } } });
    const total = tipo.preco * c.codigos.length;
    await bd.$transaction(async (tx) => {
      const pedido = await tx.pedido.create({
        data: {
          utilizadorId: contas[c.cliente].id, estado: 'PAGO', total, expiraEm: new Date(),
          itens: { create: { tipoIngressoId: tipo.id, quantidade: c.codigos.length, precoUnitario: tipo.preco, comissaoPercentagem: 10 } },
          pagamentos: { create: { metodo: 'MULTICAIXA_EXPRESS', estado: 'CONFIRMADO', montante: total, telemovel: CONTAS_TESTE[c.cliente].contacto, referenciaExterna: `SIM-TESTE-${c.codigos[0]}`, expiraEm: new Date(), confirmadoEm: new Date() } },
        },
      });
      await tx.ingresso.createMany({ data: c.codigos.map((codigo) => ({ codigo, eventoId: tipo.eventoId, tipoIngressoId: tipo.id, utilizadorId: contas[c.cliente].id, pedidoId: pedido.id })) });
      await tx.tipoIngresso.update({ where: { id: tipo.id }, data: { vendidos: { increment: c.codigos.length } } });
    });
  }

  const espacos = [
    { id: 'teste-salao-kianda', dono: 'kianda' as const, estado: 'PUBLICADO' as const, nome: 'Salão Kianda (teste)', tipo: 'Salão de festas', cidade: 'Talatona', capacidade: 350, preco: 200_000 },
    { id: 'teste-auditorio-benguela', dono: 'benguela' as const, estado: 'PUBLICADO' as const, nome: 'Auditório Praia Morena (teste)', tipo: 'Auditório', cidade: 'Benguela', capacidade: 220, preco: 150_000 },
    { id: 'teste-terraco-pendente', dono: 'mwangope' as const, estado: 'PENDENTE' as const, nome: 'Terraço Mwangope (teste)', tipo: 'Espaço ao ar livre', cidade: 'Luanda', capacidade: 120, preco: 90_000 },
  ];
  for (const { id, dono, cidade, ...e } of espacos) {
    const provincia = cidade === 'Benguela' ? 'Benguela' : 'Luanda';
    const dados = {
      ...e, cidade, provincia, donoId: contas[dono].id, endereco: `Rua de teste, ${cidade}`, descricao: 'Espaço de teste para experimentar a pesquisa, os pedidos de contacto e a aprovação.',
      comodidades: ['Estacionamento', 'Ar condicionado'], imagens: ['/imagens/heroi-esquerda.jpg'], contacto: CONTAS_TESTE[dono].contacto, email: CONTAS_TESTE[dono].email,
      textoPesquisa: normalizar(`${e.nome} ${e.tipo} ${provincia} ${cidade}`),
    };
    await bd.espaco.upsert({ where: { id }, update: {}, create: { id, ...dados } });
  }

  const perfis = [
    { conta: 'dj' as const, estado: 'APROVADO' as const, nomeArtistico: 'DJ Kalunga', nicho: 'Música', seguidores: 35_000, cacheBase: 50_000 },
    { conta: 'lia' as const, estado: 'PENDENTE' as const, nomeArtistico: 'Lia Vlogs', nicho: 'Moda', seguidores: 12_000, cacheBase: 25_000 },
  ];
  for (const { conta, ...p } of perfis) {
    const utilizadorId = contas[conta].id;
    await bd.influenciador.upsert({ where: { utilizadorId }, update: {}, create: { utilizadorId, cidade: 'Luanda', descricao: 'Perfil de teste para experimentar as propostas de publicidade.', instagram: conta, ...p } });
  }

  const influenciador = await bd.influenciador.findUniqueOrThrow({ where: { utilizadorId: contas.dj.id } });
  if (!(await bd.campanha.findUnique({ where: { id: 'teste-campanha' } }))) {
    await bd.campanha.create({
      data: {
        id: 'teste-campanha', titulo: 'Gala Mwangope (campanha de teste)', descricao: 'Campanha de teste já paga, à espera da aprovação do administrador.', local: 'Luanda', formato: 'PRESENCIAL',
        categoriaId: categoria('festivais').id, dataInicio: dia(20), dataFim: dia(20), horario: '19h00', imagem: FOTO('concerto-toto-st'), gradiente: categoria('festivais').gradiente,
        nomeOrganizador: CONTAS_TESTE.mwangope.nome, emailOrganizador: CONTAS_TESTE.mwangope.email, contactoOrganizador: CONTAS_TESTE.mwangope.contacto,
        pacote: 'SITE_REDES', preco: 60_000, estado: 'EM_ANALISE', donoId: contas.mwangope.id,
        pagamentos: { create: { tipo: 'SERVICO', metodo: 'MULTICAIXA_EXPRESS', estado: 'CONFIRMADO', montante: 60_000, referenciaExterna: 'SIM-TESTE-CAMPANHA', expiraEm: new Date(), confirmadoEm: new Date() } },
        propostas: { create: { influenciadorId: influenciador.id, cache: 50_000, ultimaOfertaPor: 'PUBLICITADOR', comissaoPercentagem: 15 } },
      },
    });
  }

  console.log(`\nDados de teste prontos (datas calculadas a partir de ${hoje}).`);
  console.log(`Administrador: ${CONTAS_TESTE.admin.email} / ${PALAVRA_PASSE_ADMIN}`);
  console.log(`Restantes contas: palavra-passe ${PALAVRA_PASSE_TESTE} (lista em docs/testes/ACESSOS_DE_TESTE.md)`);
}

principal()
  .catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; })
  .finally(() => bd.$disconnect());
