import { beforeEach, describe, expect, it } from 'vitest';
import { lerFicheiro } from '@/servidor/armazenamento';
import { criarPedido } from '@/servidor/servicos/pedidos';
import {
  alterarVendas, criarEvento, dadosRelatorio, gerarRelatorioCsv, listarDestaques, listarResumos, obterEventoPublicado, oferecerIngressos,
} from '@/servidor/servicos/eventos';
import { listarCategorias, obterCategoria } from '@/servidor/servicos/categorias';
import { esquemaEvento } from '@/servidor/validacao/esquemas';
import { bd, limparBd } from '../ajuda/bd';
import { limparEmails, ultimoEmail } from '../ajuda/emails';
import { erroDeAsync } from '../ajuda/erros';
import { criarEventoDemo, criarUtilizador, obterCategoriaTeste, tipoDe } from '../ajuda/fabricas';
import { imagemPng } from '../ajuda/ficheiros';
import { gerarPdf } from '@/servidor/relatorios/pdf';
import { gerarXlsx } from '@/servidor/relatorios/xlsx';

type Utilizador = Awaited<ReturnType<typeof criarUtilizador>>;
let dono: Utilizador;

const png = imagemPng;
const dadosEvento = () => esquemaEvento.parse({
  organizador: 'Organizador', nome: 'Festival de Teste',
  sessoes: [{ data: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10), horaInicio: '09:00', horaFim: '17:00', local: 'Luanda', categoria: 'teste', formato: 'Presencial' }],
  palavrasChave: 'música, festa',
  contacto: '923456789', email: 'org@teste.ao', iban: 'AO06000600009131542530128', descricao: 'Descrição suficientemente longa.',
  ingressos: [{ nome: 'Normal', lugares: 100, preco: 5000 }],
});

beforeEach(async () => {
  await limparBd();
  limparEmails();
  dono = await criarUtilizador();
});

describe('criarEvento', () => {
  beforeEach(async () => { await obterCategoriaTeste(); });

  it('cria o evento pendente, guarda a imagem e avisa o organizador', async () => {
    const e = await criarEvento(dono.id, dadosEvento(), png(), [png('g1.png')]);
    expect(e).toMatchObject({ estado: 'PENDENTE', horario: '09h00 - 17h00', formato: 'Presencial', categoria: 'teste' });
    expect(e.ingressos[0]).toMatchObject({ lugares: 100, disponiveis: 100, preco: 5000 });
    expect(e.palavrasChave).toEqual(['música', 'festa']);

    const ficheiro = await lerFicheiro(e.imagem!.split('/').pop()!);
    expect(ficheiro?.tipo).toBe('image/webp'); // as imagens são convertidas para WebP
    expect(ultimoEmail()).toMatchObject({ para: dono.email });
    expect(ultimoEmail()?.mensagem.assunto).toContain('Recebemos');
    expect(await obterEventoPublicado(e.id)).toBeNull(); // ainda não está publicado
  });

  it('exige imagem principal, categoria válida e formatos suportados', async () => {
    expect(await erroDeAsync(criarEvento(dono.id, dadosEvento(), null, []))).toMatchObject({ estado: 422 });
    const dados = dadosEvento();
    expect(await erroDeAsync(criarEvento(dono.id, { ...dados, sessoes: [{ ...dados.sessoes[0], categoria: 'nao-existe' }] }, png(), []))).toMatchObject({ estado: 422 });
    const pdf = new File(['x'], 'a.pdf', { type: 'application/pdf' });
    expect(await erroDeAsync(criarEvento(dono.id, dadosEvento(), pdf, []))).toMatchObject({ estado: 422 });
    expect(await bd.evento.count()).toBe(0);
  });

  it('limita a galeria a 5 fotos e 2 vídeos', async () => {
    const seis = Array.from({ length: 6 }, (_, i) => png(`g${i}.png`));
    expect(await erroDeAsync(criarEvento(dono.id, dadosEvento(), png(), seis))).toMatchObject({ estado: 422 });
    const tres = Array.from({ length: 3 }, (_, i) => new File([new Uint8Array([0])], `v${i}.mp4`, { type: 'video/mp4' }));
    expect(await erroDeAsync(criarEvento(dono.id, dadosEvento(), png(), tres))).toMatchObject({ estado: 422 });
  });

  it('converte para WebP, limita a 1600 px e descarta metadados', async () => {
    const sharp = (await import('sharp')).default;
    const grande = await sharp({ create: { width: 3200, height: 2400, channels: 3, background: '#c00' } }).jpeg().toBuffer();
    const e = await criarEvento(dono.id, dadosEvento(), new File([new Uint8Array(grande)], 'foto.jpg', { type: 'image/jpeg' }), []);
    const guardado = await lerFicheiro(e.imagem!.split('/').pop()!);
    const meta = await sharp(guardado!.dados).metadata();
    expect(meta.format).toBe('webp');
    expect(Math.max(meta.width!, meta.height!)).toBe(1600);
    expect(guardado!.dados.length).toBeLessThan(grande.length);
  });

  it('rejeita ficheiros que dizem ser imagens mas não são', async () => {
    const falsa = new File([new Uint8Array([1, 2, 3, 4])], 'falsa.png', { type: 'image/png' });
    expect(await erroDeAsync(criarEvento(dono.id, dadosEvento(), falsa, []))).toMatchObject({ estado: 422 });
    expect(await bd.evento.count()).toBe(0);
  });

  it('só serve ficheiros com nomes gerados pela aplicação (sem path traversal)', async () => {
    expect(await lerFicheiro('../../etc/passwd')).toBeNull();
    expect(await lerFicheiro('qualquer.png')).toBeNull();
  });
});

describe('consulta pública', () => {
  it('lista só eventos publicados e pesquisa sem distinguir acentos nem maiúsculas', async () => {
    const publicado = await criarEventoDemo({ donoId: dono.id });
    await criarEventoDemo({ donoId: dono.id, estado: 'PENDENTE' });
    await criarEventoDemo({ donoId: dono.id, estado: 'RECUSADO' });

    expect((await listarResumos()).itens.map((e) => e.id)).toEqual([publicado.slug]);
    expect((await listarResumos({ termo: 'LUANDA' })).total).toBe(1);
    expect((await listarResumos({ termo: 'inexistente' })).total).toBe(0);
    expect((await listarResumos({ categoria: 'outra' })).total).toBe(0);
    expect((await listarResumos({ categoria: 'teste' })).total).toBe(1);
  });

  it('o resumo é leve: sem descrição, organizador nem tipos de ingresso', async () => {
    await criarEventoDemo({ donoId: dono.id });
    const [r] = (await listarResumos()).itens;
    expect(r).toMatchObject({ id: expect.any(String), titulo: expect.any(String), local: 'Luanda', horario: '09h00 - 17h00', dataInicio: '2030-05-10' });
    expect(r).not.toHaveProperty('descricao');
    expect(r).not.toHaveProperty('ingressos');
    expect(r).not.toHaveProperty('organizador');
  });

  it('pagina e ordena por data; páginas fora do intervalo são corrigidas', async () => {
    for (let i = 0; i < 5; i++) await criarEventoDemo({ donoId: dono.id });
    const p1 = await listarResumos({ porPagina: 2 });
    expect(p1).toMatchObject({ total: 5, pagina: 1, porPagina: 2, paginas: 3 });
    expect(p1.itens).toHaveLength(2);
    const p3 = await listarResumos({ porPagina: 2, pagina: 3 });
    expect(p3.itens).toHaveLength(1);
    const alem = await listarResumos({ porPagina: 2, pagina: 99 });
    expect(alem.pagina).toBe(3);
    expect(alem.itens).toHaveLength(1); // devolve a última página em vez de uma lista vazia
    const todos = new Set([...p1.itens, ...(await listarResumos({ porPagina: 2, pagina: 2 })).itens, ...p3.itens].map((e) => e.id));
    expect(todos.size).toBe(5); // sem repetidos nem em falta entre páginas
  });

  it('destaques: só publicados e com a marca de destaque', async () => {
    const a = await criarEventoDemo({ donoId: dono.id });
    await criarEventoDemo({ donoId: dono.id });
    await criarEventoDemo({ donoId: dono.id, estado: 'PENDENTE' });
    await bd.evento.updateMany({ where: { id: a.id }, data: { destaque: true } });
    await bd.evento.updateMany({ where: { estado: 'PENDENTE' }, data: { destaque: true } });
    expect((await listarDestaques()).map((e) => e.id)).toEqual([a.slug]);
  });

  it('o evento inclui o nome da categoria (sem segunda consulta)', async () => {
    const e = await criarEventoDemo({ donoId: dono.id });
    expect((await obterEventoPublicado(e.slug))?.categoriaNome).toBe('Teste');
  });

  it('os lugares disponíveis descontam vendidos, oferecidos e reservas', async () => {
    const e = await criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Normal', preco: 1000, lugares: 10, vendidos: 3 }] });
    await bd.tipoIngresso.update({ where: { id: tipoDe(e).id }, data: { oferecidos: 1, reservados: 2 } });
    const dto = await obterEventoPublicado(e.slug);
    expect(dto?.ingressos[0]).toMatchObject({ lugares: 10, vendidos: 3, oferecidos: 1, disponiveis: 4 });
  });
});

describe('oferecerIngressos', () => {
  it('a um email sem conta: fica pendente até ele registar e confirmar', async () => {
    const e = await criarEventoDemo({ donoId: dono.id });
    await oferecerIngressos(e.slug, dono.id, { tipoId: tipoDe(e).id, quantidade: 2, email: 'novo@teste.ao' });

    expect((await bd.tipoIngresso.findUniqueOrThrow({ where: { id: tipoDe(e).id } })).oferecidos).toBe(2);
    const ingressos = await bd.ingresso.findMany();
    expect(ingressos).toHaveLength(2);
    expect(ingressos.every((i) => i.utilizadorId === null && i.emailDestinatario === 'novo@teste.ao' && i.origem === 'OFERTA')).toBe(true);
    expect(ultimoEmail()).toMatchObject({ para: 'novo@teste.ao' });
    expect(ultimoEmail()?.mensagem.assunto).toContain('Ofereceram-lhe');
  });

  it('a uma conta com email confirmado: vai directamente para a conta', async () => {
    const e = await criarEventoDemo({ donoId: dono.id });
    const amigo = await criarUtilizador({ verificado: true });
    await oferecerIngressos(e.slug, dono.id, { tipoId: tipoDe(e).id, quantidade: 1, email: amigo.email });
    expect((await bd.ingresso.findFirstOrThrow()).utilizadorId).toBe(amigo.id);
  });

  it('a uma conta por confirmar: fica pendente (não se entrega a emails não confirmados)', async () => {
    const e = await criarEventoDemo({ donoId: dono.id });
    const amigo = await criarUtilizador({ verificado: false });
    await oferecerIngressos(e.slug, dono.id, { tipoId: tipoDe(e).id, quantidade: 1, email: amigo.email });
    expect(await bd.ingresso.findFirstOrThrow()).toMatchObject({ utilizadorId: null, emailDestinatario: amigo.email });
  });

  it('não ultrapassa a lotação', async () => {
    const e = await criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Normal', preco: 1000, lugares: 2 }] });
    const erro = await erroDeAsync(oferecerIngressos(e.slug, dono.id, { tipoId: tipoDe(e).id, quantidade: 3, email: 'a@teste.ao' }));
    expect(erro).toMatchObject({ estado: 409 });
    expect((await bd.tipoIngresso.findUniqueOrThrow({ where: { id: tipoDe(e).id } })).oferecidos).toBe(0);
    expect(await bd.ingresso.count()).toBe(0);
  });

  it('só o dono do evento pode oferecer; eventos de outros dão 404', async () => {
    const e = await criarEventoDemo({ donoId: dono.id });
    const intruso = await criarUtilizador();
    const erro = await erroDeAsync(oferecerIngressos(e.slug, intruso.id, { tipoId: tipoDe(e).id, quantidade: 1, email: 'a@teste.ao' }));
    expect(erro).toMatchObject({ estado: 404 });
  });

  it('eventos por publicar não permitem ofertas', async () => {
    const e = await criarEventoDemo({ donoId: dono.id, estado: 'PENDENTE' });
    expect(await erroDeAsync(oferecerIngressos(e.slug, dono.id, { tipoId: tipoDe(e).id, quantidade: 1, email: 'a@teste.ao' }))).toMatchObject({ estado: 409 });
  });
});

describe('gestão das vendas', () => {
  it('encerrar as vendas bloqueia novos pedidos e reabrir volta a permiti-los', async () => {
    const e = await criarEventoDemo({ donoId: dono.id });
    const comprador = await criarUtilizador();
    const pedir = () => criarPedido(comprador.id, [{ eventoId: e.slug, tipoId: tipoDe(e).id, quantidade: 1 }]);

    await alterarVendas(e.slug, dono.id, true);
    expect(await erroDeAsync(pedir())).toMatchObject({ estado: 409 });
    await alterarVendas(e.slug, dono.id, false);
    await expect(pedir()).resolves.toMatchObject({ total: 10000 });
  });

  it('apenas o dono altera as vendas', async () => {
    const e = await criarEventoDemo({ donoId: dono.id });
    const intruso = await criarUtilizador();
    expect(await erroDeAsync(alterarVendas(e.slug, intruso.id, true))).toMatchObject({ estado: 404 });
  });
});

describe('eventos com várias sessões e ingressos personalizados', () => {
  beforeEach(async () => { await obterCategoriaTeste(); });

  it('guarda cada sessão e calcula o resumo (datas, horário e local)', async () => {
    const dia = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
    const dados = esquemaEvento.parse({
      ...dadosEvento(),
      sessoes: [
        { data: dia(32), horaInicio: '18:00', horaFim: '22:00', local: 'Benguela', categoria: 'teste', formato: 'Presencial' },
        { data: dia(30), horaInicio: '09:00', horaFim: '12:00', local: 'Luanda', categoria: 'teste', formato: 'Presencial' },
        { data: dia(31), horaInicio: '09:00', horaFim: '12:00', local: 'Luanda', categoria: 'teste', formato: 'Presencial' },
      ],
      ingressos: [
        { nome: 'Camarote', descricao: 'Zona lateral com bebida incluída', lugares: 20, preco: 150000, limiteCompra: 4 },
        { nome: 'Bancada Norte', lugares: 300, preco: 8000 },
      ],
    });
    const e = await criarEvento(dono.id, dados, png(), []);
    expect(e.sessoes.map((s) => s.data)).toEqual([dia(30), dia(31), dia(32)]); // por ordem cronológica
    expect(e).toMatchObject({ local: 'Vários locais', horario: 'Vários horários', dataInicio: dia(30), dataFim: dia(32) });
    expect(e.ingressos.find((t) => t.nome === 'Camarote')).toMatchObject({ descricao: 'Zona lateral com bebida incluída', limiteCompra: 4 });
    expect(e.ingressos.find((t) => t.nome === 'Bancada Norte')).toMatchObject({ limiteCompra: 10 });
  });

  it('cada sessão guarda a sua categoria e o seu formato; o evento fica com um resumo', async () => {
    const dia = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
    await bd.categoria.create({ data: { slug: 'conferencias', nome: 'Conferências', gradiente: 'linear-gradient(#111,#222)' } });
    const dados = esquemaEvento.parse({
      ...dadosEvento(),
      sessoes: [
        { data: dia(30), horaInicio: '09:00', horaFim: '17:00', local: 'Luanda', categoria: 'teste', formato: 'Presencial' },
        { data: dia(31), horaInicio: '09:00', horaFim: '17:00', local: 'Luanda', categoria: 'teste', formato: 'Presencial' },
        { data: dia(32), horaInicio: '15:00', horaFim: '17:00', local: 'Zoom', categoria: 'conferencias', formato: 'Online' },
      ],
    });
    const e = await criarEvento(dono.id, dados, png(), []);
    expect(e.sessoes.map((s) => [s.formato, s.categoria, s.categoriaNome])).toEqual([
      ['Presencial', 'teste', 'Teste'], ['Presencial', 'teste', 'Teste'], ['Online', 'conferencias', 'Conferências'],
    ]);
    expect(e).toMatchObject({ formato: 'Híbrido', categoria: 'teste' }); // resumo: formatos misturados / categoria da 1.ª sessão
    await bd.evento.update({ where: { slug: e.id }, data: { estado: 'PUBLICADO' } });

    // O evento aparece nas duas categorias e é contado uma só vez em cada uma.
    expect((await listarResumos({ categoria: 'teste' })).total).toBe(1);
    expect((await listarResumos({ categoria: 'conferencias' })).total).toBe(1);
    const totais = Object.fromEntries((await listarCategorias()).map((c) => [c.slug, c.total]));
    expect(totais).toMatchObject({ teste: 1, conferencias: 1 });
    expect((await obterCategoria('conferencias'))?.total).toBe(1);
  });
});

describe('relatórios PDF e Excel', () => {
  it('somam vendas por tipo, método de pagamento e ofertas', async () => {
    const e = await criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Normal', preco: 10000, lugares: 20, vendidos: 3 }, { nome: 'VIP', preco: 50000, lugares: 5, vendidos: 1 }] });
    const comprador = await criarUtilizador();
    const pagar = async (tipo: ReturnType<typeof tipoDe>, quantidade: number, metodo: 'REFERENCIA' | 'MULTICAIXA_EXPRESS') => {
      const total = tipo.preco * quantidade;
      const pedido = await bd.pedido.create({ data: { utilizadorId: comprador.id, estado: 'PAGO', total, expiraEm: new Date(), itens: { create: [{ tipoIngressoId: tipo.id, quantidade, precoUnitario: tipo.preco }] } } });
      await bd.pagamento.create({ data: { pedidoId: pedido.id, metodo, estado: 'CONFIRMADO', montante: total, expiraEm: new Date() } });
    };
    await pagar(tipoDe(e, 'Normal'), 2, 'REFERENCIA');
    await pagar(tipoDe(e, 'Normal'), 1, 'MULTICAIXA_EXPRESS');
    await pagar(tipoDe(e, 'VIP'), 1, 'REFERENCIA');
    await oferecerIngressos(e.slug, dono.id, { tipoId: tipoDe(e, 'Normal').id, quantidade: 2, email: 'oferta@teste.ao' });

    const d = await dadosRelatorio(e.slug, dono.id);
    expect(d.tipos.find((t) => t.nome === 'Normal')).toMatchObject({ ingressos: 5, pessoas: 5, total: 30000 }); // 5 ingressos, mas só os 3 vendidos são dinheiro
    expect(d.pagamentos).toEqual({ referencia: 70000, multicaixaExpress: 10000, oferta: 20000, efectivo: 80000 });
    expect(d.totais.total).toBe(80000);

    const pdf = gerarPdf(d);
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pdf.subarray(-5).toString()).toBe('%%EOF');
    const xlsx = gerarXlsx(d);
    expect(xlsx.subarray(0, 2).toString()).toBe('PK');
  });

  it('não geram relatórios de eventos de outros', async () => {
    const e = await criarEventoDemo({ donoId: dono.id });
    const intruso = await criarUtilizador();
    expect(await erroDeAsync(dadosRelatorio(e.slug, intruso.id))).toMatchObject({ estado: 404 });
  });
});

describe('relatório CSV', () => {
  it('inclui totais e previsão, com BOM para abrir bem no Excel', async () => {
    const e = await criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Normal', preco: 10000, lugares: 10, vendidos: 3 }, { nome: 'VIP', preco: 50000, lugares: 2, vendidos: 1 }] });
    const comprador = await criarUtilizador();
    for (const [tipo, quantidade, devolvidos] of [['Normal', 4, 1], ['VIP', 1, 0]] as const) {
      const t = tipoDe(e, tipo);
      // O preço pago (e não o actual) é o que conta, e o que foi devolvido não conta.
      await bd.pedido.create({ data: { utilizadorId: comprador.id, estado: 'PAGO', total: t.preco * quantidade, expiraEm: new Date(), itens: { create: [{ tipoIngressoId: t.id, quantidade, devolvidos, precoUnitario: t.preco }] } } });
      await bd.tipoIngresso.update({ where: { id: t.id }, data: { preco: t.preco + 500 } });
    }
    const { nome, csv } = await gerarRelatorioCsv(e.slug, dono.id);
    expect(nome).toBe(`relatorio-${e.slug}.csv`);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"Tipo";"Descrição";"Preço (Kz)"');
    expect(csv).toContain('"Total vendido (Kz)";"80000"'); // preços pagos: (4 − 1)×10000 + 1×50000
    expect(csv).toContain('"Previsão de venda (Kz)";"206000"'); // preços actuais: 10×10500 + 2×50500
  });

  it('não gera relatórios de eventos de outros', async () => {
    const e = await criarEventoDemo({ donoId: dono.id });
    const intruso = await criarUtilizador();
    expect(await erroDeAsync(gerarRelatorioCsv(e.slug, intruso.id))).toMatchObject({ estado: 404 });
  });
});
