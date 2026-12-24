import { LOGO_ALTURA, LOGO_LARGURA, LOGO_PNG_BASE64 } from './logo';
import { kz, linhasInfo } from './formato';
import type { DadosRelatorio } from './tipos';
import type { Idioma } from '@/i18n/config';
import { traduzir } from '@/i18n/traduzir';

// Larguras (1/1000 em) do Helvetica, caracteres 32–126 (tabelas AFM padrão do PDF).
const L_NORMAL = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const L_NEGRITO = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];

type Fonte = 'F1' | 'F2' | 'F3'; // normal, negrito, itálico
const AMARELO = '1 0.95 0';
const CINZA = '0.65 0.65 0.65';

/** Letras acentuadas medem o mesmo que a letra base; o resto cai para a largura média. */
function largura(texto: string, fonte: Fonte, tamanho: number): number {
  const tabela = fonte === 'F2' ? L_NEGRITO : L_NORMAL;
  let w = 0;
  for (const ch of texto.normalize('NFD').replace(/[̀-ͯ]/g, '')) {
    const c = ch.charCodeAt(0);
    w += c >= 32 && c <= 126 ? tabela[c - 32] : 556;
  }
  return (w * tamanho) / 1000;
}

const CP1252: Record<string, number> = { '–': 0x96, '—': 0x97, '€': 0x80, '“': 0x93, '”': 0x94, '‘': 0x91, '’': 0x92, '•': 0x95 };
/** Texto -> literal PDF em WinAnsi (cp1252). */
function literal(texto: string): string {
  let s = '(';
  for (const ch of texto) {
    let c = CP1252[ch] ?? ch.charCodeAt(0);
    if (c > 255) c = 0x3f;
    if (ch === '(' || ch === ')' || ch === '\\') s += `\\${ch}`;
    else if (c < 32 || c > 126) s += `\\${c.toString(8).padStart(3, '0')}`;
    else s += ch;
  }
  return s + ')';
}

const num = (n: number) => (Math.round(n * 100) / 100).toString();

class Pagina {
  partes: string[] = [];
  texto(x: number, y: number, t: string, fonte: Fonte, tamanho: number, cor = '0 0 0', alinhar: 'e' | 'd' | 'c' = 'e') {
    if (!t) return;
    const w = largura(t, fonte, tamanho);
    const px = alinhar === 'd' ? x - w : alinhar === 'c' ? x - w / 2 : x;
    this.partes.push(`BT /${fonte} ${tamanho} Tf ${cor} rg ${num(px)} ${num(y)} Td ${literal(t)} Tj ET`);
  }
  linha(x1: number, y1: number, x2: number, y2: number, espessura: number, cor: string) {
    this.partes.push(`${cor} RG ${espessura} w ${num(x1)} ${num(y1)} m ${num(x2)} ${num(y2)} l S`);
  }
  logo(x: number, y: number, larg: number, alt: number) {
    this.partes.push(`q ${num(larg)} 0 0 ${num(alt)} ${num(x)} ${num(y)} cm /Im1 Do Q`);
  }
}

/** Divide o texto em linhas que cabem em `max` pontos. */
function quebrar(texto: string, fonte: Fonte, tamanho: number, max: number): string[] {
  const saida: string[] = [];
  let atual = '';
  for (const palavra of texto.split(' ')) {
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (largura(tentativa, fonte, tamanho) <= max || !atual) atual = tentativa;
    else { saida.push(atual); atual = palavra; }
  }
  if (atual) saida.push(atual);
  return saida;
}

/** Lê do PNG (RGB, 8 bits, sem entrelaçamento) os dados comprimidos, que o PDF aceita tal e qual (Predictor 15). */
function dadosPng(png: Buffer) {
  let pos = 8;
  const idat: Buffer[] = [];
  let largura = 0, altura = 0;
  while (pos < png.length) {
    const tam = png.readUInt32BE(pos);
    const tipo = png.toString('ascii', pos + 4, pos + 8);
    if (tipo === 'IHDR') { largura = png.readUInt32BE(pos + 8); altura = png.readUInt32BE(pos + 12); }
    if (tipo === 'IDAT') idat.push(png.subarray(pos + 8, pos + 8 + tam));
    pos += 12 + tam;
  }
  return { largura, altura, dados: Buffer.concat(idat) };
}

/** Relatório de vendas em PDF (A4), no modelo da Billet: logótipo, tabelas com linhas amarelas, rodapé e numeração. */
export function gerarPdf(d: DadosRelatorio, idioma: Idioma = 'pt-AO'): Buffer {
  const t = (s: string) => traduzir(idioma, s);
  const A4 = { l: 595.28, a: 841.89 };
  const ME = 60, MD = A4.l - 60, TOPO = A4.a - 56, BASE = 140;
  const paginas: Pagina[] = [new Pagina()];
  let p = paginas[0];
  let y = TOPO;

  const garantir = (altura: number) => {
    if (y - altura >= BASE) return;
    p = new Pagina(); paginas.push(p); y = TOPO;
  };

  // Logótipo
  const logoL = 150, logoA = (LOGO_ALTURA * logoL) / LOGO_LARGURA;
  p.logo(ME, y - logoA, logoL, logoA);
  y -= logoA + 38;

  p.texto(ME, y, t('RESUMO DE VENDAS'), 'F2', 15);
  y -= 26;

  // Informação (rótulo a negrito + valor)
  for (const l of linhasInfo(d, idioma)) {
    const rotulo = l.rotulo ? `${l.rotulo}: ` : '';
    const recuo = largura(rotulo, 'F2', 9.5);
    const linhas = quebrar(l.valor, 'F1', 9.5, MD - ME - recuo);
    garantir(linhas.length * 13 + 8);
    linhas.forEach((t, i) => {
      if (i === 0) p.texto(ME, y, rotulo, 'F2', 9.5);
      p.texto(ME + recuo, y, t, 'F1', 9.5);
      y -= 13;
    });
    y -= 7;
  }
  y -= 12;

  // Tabela de tipos
  const cI = 345, cP = 425, cT = MD; // colunas (alinhadas à direita)
  const cabecalho = () => {
    p.texto(ME + 6, y, t('TIPO'), 'F2', 9.5);
    p.texto(cI, y, t('INGRESSOS'), 'F2', 9.5, '0 0 0', 'd');
    p.texto(cP, y, t('PESSOAS'), 'F2', 9.5, '0 0 0', 'd');
    p.texto(cT - 6, y, t('TOTAL (KZ)'), 'F2', 9.5, '0 0 0', 'd');
    p.linha(ME, y - 5, MD, y - 5, 1.4, AMARELO);
    y -= 22;
  };
  garantir(60); cabecalho();
  for (const t of d.tipos) {
    if (y - 18 < BASE) { p = new Pagina(); paginas.push(p); y = TOPO; cabecalho(); }
    p.texto(ME + 6, y, t.nome.toUpperCase().slice(0, 40), 'F1', 9.5);
    p.texto(cI, y, String(t.ingressos), 'F1', 9.5, '0 0 0', 'd');
    p.texto(cP, y, String(t.pessoas), 'F1', 9.5, '0 0 0', 'd');
    p.texto(cT - 6, y, kz(t.total), 'F1', 9.5, '0 0 0', 'd');
    y -= 18;
  }
  garantir(40);
  p.linha(ME, y + 12, MD, y + 12, 1.4, AMARELO);
  p.texto(cI - 80, y, t('TOTAL'), 'F2', 9.5, '0 0 0', 'd');
  p.texto(cI, y, String(d.totais.ingressos), 'F2', 9.5, '0 0 0', 'd');
  p.texto(cP, y, String(d.totais.pessoas), 'F2', 9.5, '0 0 0', 'd');
  p.texto(cT - 6, y, kz(d.totais.total), 'F2', 9.5, '0 0 0', 'd');
  p.linha(ME, y - 6, MD, y - 6, 1.4, AMARELO);
  y -= 38;

  // Pagamentos
  garantir(110);
  const xr = 300;
  const pag = (rotulo: string, valor: number) => {
    p.texto(xr + 6, y, rotulo, 'F2', 9.5);
    p.texto(MD - 6, y, kz(valor), 'F1', 9.5, '0 0 0', 'd');
    y -= 17;
  };
  pag(t('REFERÊNCIA'), d.pagamentos.referencia);
  pag(t('MULTICAIXA EXPRESS'), d.pagamentos.multicaixaExpress);
  pag(t('OFERTA'), d.pagamentos.oferta);
  p.linha(xr, y + 11, MD, y + 11, 1.4, AMARELO);
  p.texto(xr + 6, y - 3, t('TOTAL EFECTIVO'), 'F2', 9.5);
  p.texto(MD - 6, y - 3, kz(d.pagamentos.efectivo), 'F2', 9.5, '0 0 0', 'd');
  p.linha(xr, y - 9, MD, y - 9, 1.4, AMARELO);

  // Rodapé e numeração em todas as páginas
  const total = paginas.length;
  paginas.forEach((pg, i) => {
    const centro = A4.l / 2;
    pg.texto(centro, 120, t('GERADO PELA BILLET ANGOLA'), 'F3', 9.5, CINZA, 'c');
    pg.texto(centro, 107, `${t('DATA DO RELATÓRIO')} ${d.geradoEm.data} | ${d.geradoEm.hora}`, 'F3', 9.5, CINZA, 'c');
    pg.texto(MD, 70, `${t('PÁG.')} ${i + 1}/${total}`, 'F3', 9.5, CINZA, 'd');
  });

  // ---- Montagem do ficheiro PDF ----
  const png = dadosPng(Buffer.from(LOGO_PNG_BASE64, 'base64'));
  const objectos: Buffer[] = [];
  const add = (conteudo: string | Buffer) => { objectos.push(Buffer.isBuffer(conteudo) ? conteudo : Buffer.from(conteudo, 'latin1')); return objectos.length; };
  // 1 catálogo, 2 páginas, 3-5 fontes, 6 imagem; depois, por página: conteúdo + página
  add('<< /Type /Catalog /Pages 2 0 R >>');
  add('PLACEHOLDER');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>');
  add(Buffer.concat([
    Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${png.largura} /Height ${png.altura} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors 3 /BitsPerComponent 8 /Columns ${png.largura} >> /Length ${png.dados.length} >>\nstream\n`, 'latin1'),
    png.dados, Buffer.from('\nendstream', 'latin1'),
  ]));
  const ids: number[] = [];
  for (const pg of paginas) {
    const fluxo = Buffer.from(pg.partes.join('\n'), 'latin1');
    const c = add(Buffer.concat([Buffer.from(`<< /Length ${fluxo.length} >>\nstream\n`, 'latin1'), fluxo, Buffer.from('\nendstream', 'latin1')]));
    const pagina = add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.l} ${A4.a}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> /XObject << /Im1 6 0 R >> >> /Contents ${c} 0 R >>`);
    ids.push(pagina);
  }
  objectos[1] = Buffer.from(`<< /Type /Pages /Kids [${ids.map((i) => `${i} 0 R`).join(' ')}] /Count ${ids.length} >>`, 'latin1');

  const partes: Buffer[] = [Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'latin1')];
  const offsets: number[] = [];
  let pos = partes[0].length;
  objectos.forEach((o, i) => {
    offsets.push(pos);
    const bloco = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`, 'latin1'), o, Buffer.from('\nendobj\n', 'latin1')]);
    partes.push(bloco); pos += bloco.length;
  });
  const xref = [`xref\n0 ${objectos.length + 1}\n0000000000 65535 f \n`, ...offsets.map((o) => `${o.toString().padStart(10, '0')} 00000 n \n`)].join('');
  partes.push(Buffer.from(`${xref}trailer\n<< /Size ${objectos.length + 1} /Root 1 0 R >>\nstartxref\n${pos}\n%%EOF`, 'latin1'));
  return Buffer.concat(partes);
}
