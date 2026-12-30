import { PrismaClient, type Formato } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { categoriasDemo } from './dados-categorias';
import { eventosDemo } from './dados-demo';
import { normalizar } from '../src/utilitarios/formatar';

const bd = new PrismaClient();
const FORMATOS: Record<string, Formato> = { Presencial: 'PRESENCIAL', Online: 'ONLINE', 'Híbrido': 'HIBRIDO' };
const data = (iso: string) => new Date(`${iso}T00:00:00Z`);

/** Uma sessão por dia, a partir do período e do horário do evento demo («10h00 - 17h00» ou «07h00»). */
function sessoesDe(e: (typeof eventosDemo)[number], categorias: Map<string, string>) {
  const [ini, fim = ini] = e.horario.split(' - ').map((h) => h.replace('h', ':'));
  const sessoes = [];
  for (let d = data(e.dataInicio), ultimo = data(e.dataFim ?? e.dataInicio), ordem = 0; d <= ultimo; d = new Date(d.getTime() + 86_400_000), ordem++) {
    sessoes.push({ data: d, horaInicio: ini, horaFim: fim, local: e.local, formato: FORMATOS[e.formato], categoriaId: categorias.get(e.categoria)!, ordem });
  }
  return sessoes;
}

const FOTOS = ['/imagens/eventos/business-summit.jpg', '/imagens/eventos/brunch-mangais.jpg', '/imagens/heroi-esquerda.jpg', '/imagens/heroi-direita.jpg'];

/** Espaços de exemplo (ids fixos: voltar a correr a semente não os duplica). As fotos são imagens de `public/` só para demonstração. */
async function semearEspacos(donoId: string) {
  const espacos = [
    { id: 'demo-salao-girassol', nome: 'Salão Girassol', tipo: 'Salão de festas', provincia: 'Luanda', cidade: 'Talatona', endereco: 'Rua das Flores, Condomínio Girassol', capacidade: 400, preco: 250_000, comodidades: ['Estacionamento', 'Ar condicionado', 'Som e iluminação', 'Palco', 'Gerador'], descricao: 'Salão amplo e climatizado, ideal para casamentos, aniversários e eventos corporativos. Estacionamento para 120 viaturas e gerador próprio.' },
    { id: 'demo-auditorio-kilamba', nome: 'Auditório Kilamba', tipo: 'Auditório', provincia: 'Luanda', cidade: 'Kilamba', endereco: 'Av. Principal do Kilamba, bloco C', capacidade: 250, preco: 150_000, comodidades: ['Ar condicionado', 'Som e iluminação', 'Palco', 'Wi-Fi', 'Acessibilidade'], descricao: 'Auditório com plateia inclinada, projecção e som profissional. Perfeito para conferências, palestras e lançamentos.' },
    { id: 'demo-jardim-miramar', nome: 'Jardim Miramar', tipo: 'Quinta / Jardim', provincia: 'Luanda', cidade: 'Miramar', endereco: 'Rua Rainha Ginga, Miramar', capacidade: 600, preco: 400_000, comodidades: ['Estacionamento', 'Segurança', 'Cozinha / Catering', 'Mesas e cadeiras', 'Casas de banho'], descricao: 'Jardim ao ar livre com vista para a baía, ideal para festivais, casamentos e eventos de marca. Cozinha de apoio e segurança incluídas.' },
    { id: 'demo-hotel-benguela', nome: 'Centro de Conferências Costa Azul', tipo: 'Centro de conferências', provincia: 'Benguela', cidade: 'Lobito', endereco: 'Av. da Restinga, Lobito', capacidade: 300, preco: 180_000, comodidades: ['Ar condicionado', 'Wi-Fi', 'Cozinha / Catering', 'Estacionamento', 'Som e iluminação'], descricao: 'Salas modulares para congressos e formações, com apoio de catering e alojamento no hotel ao lado.' },
    { id: 'demo-pavilhao-huambo', nome: 'Pavilhão Multiusos do Huambo', tipo: 'Pavilhão / Estádio', provincia: 'Huambo', cidade: 'Huambo', endereco: 'Zona Desportiva, Huambo', capacidade: 3000, comodidades: ['Estacionamento', 'Segurança', 'Casas de banho', 'Camarins', 'Gerador'], descricao: 'Pavilhão coberto para concertos, jogos e grandes feiras. Preço sob consulta, conforme a duração e a montagem.' },
    { id: 'demo-bar-ilha', nome: 'Espaço Ilha Lounge', tipo: 'Restaurante / Bar', provincia: 'Luanda', cidade: 'Ilha de Luanda', endereco: 'Rua da Ilha, Ilha do Cabo', capacidade: 150, preco: 120_000, comodidades: ['Som e iluminação', 'Cozinha / Catering', 'Ar condicionado', 'Segurança'], descricao: 'Lounge à beira-mar com palco pequeno e cozinha. Óptimo para showcases, lançamentos e jantares de empresa.' },
  ];
  for (const [i, e] of espacos.entries()) {
    const { id, preco, ...resto } = e as typeof e & { preco?: number };
    const dados = { ...resto, preco: preco ?? null, donoId, imagens: [FOTOS[i % FOTOS.length], FOTOS[(i + 1) % FOTOS.length]], contacto: '911111111', email: 'paulo@billetangola.ao', estado: 'PUBLICADO' as const, textoPesquisa: normalizar([e.nome, e.tipo, e.provincia, e.cidade, e.endereco].join(' ')) };
    await bd.espaco.upsert({ where: { id }, update: {}, create: { id, ...dados } });
  }
}

/** Influenciadores aprovados e dois anúncios activos, para ver Publicitar a funcionar. */
async function semearPublicidade(hash: string, donoId: string, categorias: Map<string, string>) {
  const influenciadores = [
    { email: 'ana.star@billetangola.ao', nome: 'Ana Costa', nomeArtistico: 'Ana Star', nicho: 'Música e eventos', cidade: 'Luanda', seguidores: 48_000, instagram: 'anastar', tiktok: 'anastar', cacheBase: 60_000, descricao: 'Criadora de conteúdo sobre música, festivais e vida nocturna em Luanda.' },
    { email: 'kiala.tv@billetangola.ao', nome: 'Kiala Mendes', nomeArtistico: 'Kiala TV', nicho: 'Negócios e empreendedorismo', cidade: 'Luanda', seguidores: 22_500, instagram: 'kialatv', youtube: 'kialatv', cacheBase: 40_000, descricao: 'Entrevistas e cobertura de conferências, feiras e eventos de negócios.' },
    { email: 'lu.sabores@billetangola.ao', nome: 'Luzia Pedro', nomeArtistico: 'Lu Sabores', nicho: 'Gastronomia', cidade: 'Benguela', seguidores: 15_200, instagram: 'lusabores', facebook: 'lusabores', cacheBase: 30_000, descricao: 'Reviews de restaurantes, brunches e festivais gastronómicos.' },
  ];
  for (const { email, nome, ...perfil } of influenciadores) {
    const u = await bd.utilizador.upsert({ where: { email }, update: {}, create: { nome, email, contacto: '922222222', palavraPasseHash: hash, emailVerificadoEm: new Date() } });
    await bd.influenciador.upsert({ where: { utilizadorId: u.id }, update: {}, create: { utilizadorId: u.id, estado: 'APROVADO', ...perfil } });
  }
  const anuncios = [
    { id: 'demo-anuncio-premium', titulo: 'Festival de Verão Luanda', pacote: 'PREMIUM' as const, preco: 120_000, imagem: '/imagens/eventos/concerto-toto-st.jpg', categoria: 'festivais', local: 'Ilha de Luanda', descricao: 'Três dias de música ao vivo, gastronomia e artes na Ilha de Luanda.' },
    { id: 'demo-anuncio-site', titulo: 'Feira de Empreendedorismo', pacote: 'SITE' as const, preco: 25_000, imagem: '/imagens/eventos/fin-summit.jpg', categoria: 'networking', local: 'Centro de Convenções de Talatona', descricao: 'Exposição e networking para pequenos e médios negócios.' },
  ];
  const categoriaId = [...categorias.values()][0];
  const hoje = new Date();
  const dia = (n: number) => new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), hoje.getUTCDate() + n));
  for (const a of anuncios) {
    await bd.campanha.upsert({
      where: { id: a.id }, update: {},
      create: {
        id: a.id, titulo: a.titulo, descricao: a.descricao, local: a.local, formato: 'PRESENCIAL', categoriaId: categorias.get(a.categoria) ?? categoriaId,
        dataInicio: dia(20), dataFim: dia(22), horario: '10h00 - 22h00', imagem: a.imagem, gradiente: 'linear-gradient(160deg,#ef8a4b,#4a5a8a)',
        nomeOrganizador: 'Organização Demo', emailOrganizador: 'paulo@billetangola.ao', contactoOrganizador: '911111111',
        pacote: a.pacote, preco: a.preco, estado: 'ACTIVA', activaDe: new Date(), activaAte: dia(30), donoId,
      },
    });
  }
}

async function semearCategorias() {
  const categorias = new Map<string, string>();
  for (const [ordem, c] of categoriasDemo.entries()) {
    const r = await bd.categoria.upsert({
      where: { slug: c.slug }, update: { nome: c.nome, gradiente: c.gradiente, ordem },
      create: { slug: c.slug, nome: c.nome, gradiente: c.gradiente, ordem },
    });
    categorias.set(c.slug, r.id);
  }

  return categorias;
}

/** Os dados de demonstração têm contas com palavra-passe conhecida: só podem existir numa base de dados local. */
function exigirAmbienteLocal(): string {
  const anfitriao = new URL(process.env.DATABASE_URL ?? 'postgresql://desconhecido').hostname;
  if (process.env.NODE_ENV === 'production' || !['localhost', '127.0.0.1', 'bd'].includes(anfitriao)) {
    throw new Error(`Dados de demonstração recusados: «${anfitriao}» não é uma base de dados local. Em produção use «npm run bd:categorias».`);
  }
  const palavraPasse = process.env.SEMENTE_PALAVRA_PASSE ?? '';
  if (palavraPasse.length < 8) throw new Error('Defina SEMENTE_PALAVRA_PASSE (pelo menos 8 caracteres) no .env.');
  return palavraPasse;
}

async function principal() {
  // A verificação vem antes de qualquer escrita.
  const soCategorias = process.argv.includes('--so-categorias');
  const palavraPasse = soCategorias ? '' : exigirAmbienteLocal();
  const categorias = await semearCategorias();
  if (soCategorias) {
    console.log(`Categorias criadas ou actualizadas: ${categorias.size}.`);
    return;
  }
  const hash = await bcrypt.hash(palavraPasse, 12);

  const admin = await bd.utilizador.upsert({
    where: { email: 'admin@billetangola.ao' }, update: {},
    create: { nome: 'Administração Billet', email: 'admin@billetangola.ao', contacto: '900000000', palavraPasseHash: hash, papel: 'ADMIN', emailVerificadoEm: new Date() },
  });
  const demo = await bd.utilizador.upsert({
    where: { email: 'paulo@billetangola.ao' }, update: {},
    create: { nome: 'Paulo Ximana', email: 'paulo@billetangola.ao', contacto: '911111111', palavraPasseHash: hash, emailVerificadoEm: new Date() },
  });

  for (const e of eventosDemo) {
    await bd.evento.upsert({
      where: { slug: e.id }, update: { imagemPrincipal: e.imagem ?? null },
      create: {
        slug: e.id, titulo: e.titulo, local: e.local, formato: FORMATOS[e.formato],
        dataInicio: data(e.dataInicio), dataFim: e.dataFim ? data(e.dataFim) : null, horario: e.horario,
        descricao: e.descricao, palavrasChave: e.palavrasChave, gradiente: e.gradiente, imagemPrincipal: e.imagem ?? null,
        textoPesquisa: normalizar([e.titulo, e.local, e.organizador.nome, ...e.palavrasChave].join(' ')),
        nomeOrganizador: e.organizador.nome, emailOrganizador: e.organizador.email, contactoOrganizador: e.organizador.contacto.replace(/\s/g, ''),
        iban: 'AO06000000000000000000000', estado: 'PUBLICADO', destaque: !!e.destaque,
        categoriaId: categorias.get(e.categoria)!, donoId: e.geridoPeloUtilizador ? demo.id : admin.id,
        sessoes: { create: sessoesDe(e, categorias) },
        tiposIngresso: { create: e.ingressos.map((t) => ({ nome: t.nome, preco: t.preco, lugares: t.lugares, vendidos: t.vendidos })) },
      },
    });
  }
  await semearEspacos(demo.id);
  await semearPublicidade(hash, demo.id, categorias);
  console.log(`Semente concluída. Contas: admin@billetangola.ao e paulo@billetangola.ao (palavra-passe: a de SEMENTE_PALAVRA_PASSE)`);
}

principal()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => bd.$disconnect());
