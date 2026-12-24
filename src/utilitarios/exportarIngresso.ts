import type { Ingresso } from '@/tipos';
import { formatarPeriodoExtenso } from './formatar';
import { traduzir } from '@/i18n/traduzir';
import { paraIdioma } from '@/i18n/config';

/**
 * Exportação do ingresso feita inteiramente no navegador (sem pedidos extra ao servidor e sem bibliotecas):
 *  - PNG: desenhado num <canvas>;
 *  - PDF: uma página que contém essa mesma imagem (JPEG), escrita à mão em poucas linhas.
 * Este módulo só é carregado quando o utilizador carrega num botão de exportar.
 */

const LARGURA = 800;
/** Altura máxima de trabalho; a imagem final é cortada à altura real do conteúdo. */
const ALTURA_MAX = 1700;
const ESCALA = 2;

const AMARELO = '#fdca00';
const PRETO = '#000000';
const TEXTO = '#1b1d22';
const SUAVE = '#4a4d57';

export const nomeFicheiro = (i: Ingresso, extensao: 'png' | 'pdf') => `Ingresso Billet ${i.codigo}`.replace(/[^\p{L}\p{N} ._-]/gu, '') + `.${extensao}`;

/** Descarrega o QR (SVG, só acessível ao dono) e transforma-o numa imagem utilizável no canvas. */
async function carregarQr(codigo: string): Promise<HTMLImageElement> {
  const resposta = await fetch(`/api/ingressos/${encodeURIComponent(codigo)}/qr`, { credentials: 'same-origin' });
  if (!resposta.ok) throw new Error('Não foi possível obter o código QR do ingresso.');
  let svg = await resposta.text();
  // Sem dimensões próprias, alguns navegadores não desenham o SVG no canvas.
  if (!/<svg[^>]*\swidth=/.test(svg)) svg = svg.replace('<svg', '<svg width="512" height="512"');
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((ok, falha) => {
      img.onload = () => ok();
      img.onerror = () => falha(new Error('Não foi possível ler o código QR.'));
      img.src = url;
    });
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function quebrarLinhas(ctx: CanvasRenderingContext2D, texto: string, largura: number, maxLinhas: number): string[] {
  const linhas: string[] = [];
  let actual = '';
  for (const palavra of texto.split(/\s+/)) {
    const tentativa = actual ? `${actual} ${palavra}` : palavra;
    if (ctx.measureText(tentativa).width <= largura || !actual) actual = tentativa;
    else { linhas.push(actual); actual = palavra; }
  }
  if (actual) linhas.push(actual);
  if (linhas.length > maxLinhas) {
    const cortadas = linhas.slice(0, maxLinhas);
    let ultima = cortadas[maxLinhas - 1];
    while (ctx.measureText(`${ultima}…`).width > largura && ultima.length > 1) ultima = ultima.slice(0, -1);
    cortadas[maxLinhas - 1] = `${ultima}…`;
    return cortadas;
  }
  return linhas;
}

function rectArredondado(ctx: CanvasRenderingContext2D, x: number, y: number, l: number, a: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, l, a, r);
}

async function desenhar(i: Ingresso, idioma: string): Promise<HTMLCanvasElement> {
  const t = (s: string) => traduzir(paraIdioma(idioma), s);
  const [qr] = await Promise.all([carregarQr(i.codigo), document.fonts?.ready]);
  const fonte = getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif';

  const canvas = document.createElement('canvas');
  canvas.width = LARGURA * ESCALA;
  canvas.height = ALTURA_MAX * ESCALA;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('O navegador não suporta a exportação de imagens.');
  ctx.scale(ESCALA, ESCALA);
  ctx.textBaseline = 'alphabetic';

  // Fundo e cabeçalho
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, LARGURA, ALTURA_MAX);
  ctx.fillStyle = PRETO;
  ctx.fillRect(0, 0, LARGURA, 120);
  ctx.fillStyle = '#ffffff';
  ctx.font = `600 56px ${fonte}`;
  ctx.fillText('Billet®', 48, 82);
  ctx.textAlign = 'right';
  ctx.fillStyle = AMARELO;
  ctx.font = `500 26px ${fonte}`;
  ctx.fillText(t('INGRESSO'), LARGURA - 48, 78);
  ctx.textAlign = 'left';

  // Título do evento
  let y = 200;
  ctx.fillStyle = TEXTO;
  ctx.font = `700 46px ${fonte}`;
  for (const linha of quebrarLinhas(ctx, i.titulo, LARGURA - 96, 3)) {
    ctx.fillText(linha, 48, y);
    y += 58;
  }

  // Detalhes
  y += 10;
  const detalhe = (rotulo: string, valor: string) => {
    ctx.fillStyle = SUAVE;
    ctx.font = `400 24px ${fonte}`;
    ctx.fillText(rotulo, 48, y);
    ctx.fillStyle = TEXTO;
    ctx.font = `500 28px ${fonte}`;
    const linhas = quebrarLinhas(ctx, valor, LARGURA - 96, 2);
    y += 36;
    for (const l of linhas) { ctx.fillText(l, 48, y); y += 36; }
    y += 14;
  };
  detalhe(t('Data'), formatarPeriodoExtenso(i.dataInicio, i.dataFim, idioma));
  detalhe(t('Horário'), t(i.horario));
  detalhe(t('Local'), t(i.local));
  detalhe(t('Ingresso'), `${i.tipoNome}${i.origem === 'OFERTA' ? t(' (oferta)') : ''}`);

  // Linha picotada
  y = y + 20;
  ctx.strokeStyle = '#c9c9c9';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  ctx.beginPath(); ctx.moveTo(48, y); ctx.lineTo(LARGURA - 48, y); ctx.stroke();
  ctx.setLineDash([]);

  // Bloco do QR
  const topoQr = y + 36;
  const caixa = 330;
  const xCaixa = (LARGURA - caixa) / 2;
  ctx.fillStyle = AMARELO;
  rectArredondado(ctx, 48, topoQr - 18, LARGURA - 96, caixa + 36 + 78, 28); ctx.fill();
  ctx.fillStyle = '#ffffff';
  rectArredondado(ctx, xCaixa, topoQr, caixa, caixa, 20); ctx.fill();
  ctx.drawImage(qr, xCaixa + 14, topoQr + 14, caixa - 28, caixa - 28);

  ctx.textAlign = 'center';
  ctx.fillStyle = PRETO;
  ctx.font = `600 28px "Courier New", monospace`;
  ctx.fillText(i.codigo, LARGURA / 2, topoQr + caixa + 44);
  ctx.font = `400 22px ${fonte}`;
  ctx.fillText(t('Apresente este código à entrada do evento'), LARGURA / 2, topoQr + caixa + 80);

  // Estado «já utilizado»
  if (i.usado) {
    ctx.save();
    ctx.translate(LARGURA / 2, topoQr + caixa / 2);
    ctx.rotate(-0.35);
    ctx.fillStyle = 'rgba(60,60,60,.88)';
    rectArredondado(ctx, -190, -42, 380, 84, 14); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 40px ${fonte}`;
    ctx.fillText(t('JÁ UTILIZADO'), 0, 14);
    ctx.restore();
  }
  ctx.textAlign = 'left';

  // Corta à altura real do conteúdo (fim do bloco amarelo + margem).
  const alturaFinal = Math.min(ALTURA_MAX, Math.ceil(topoQr + caixa + 96 + 48));
  const final = document.createElement('canvas');
  final.width = canvas.width;
  final.height = alturaFinal * ESCALA;
  const fctx = final.getContext('2d');
  if (!fctx) throw new Error('O navegador não suporta a exportação de imagens.');
  fctx.drawImage(canvas, 0, 0);
  return final;
}

const paraBlob = (canvas: HTMLCanvasElement, tipo: string, qualidade?: number) =>
  new Promise<Blob>((ok, falha) => canvas.toBlob((b) => (b ? ok(b) : falha(new Error('Não foi possível criar a imagem.'))), tipo, qualidade));

export async function gerarPng(i: Ingresso, idioma = 'pt-AO'): Promise<Blob> {
  return paraBlob(await desenhar(i, idioma), 'image/png');
}

/** PDF de uma página (largura de 420 pt, ≈ A5) com a imagem do ingresso. Sem bibliotecas: 5 objectos PDF. */
export async function gerarPdf(i: Ingresso, idioma = 'pt-AO'): Promise<Blob> {
  const canvas = await desenhar(i, idioma);
  const jpeg = new Uint8Array(await (await paraBlob(canvas, 'image/jpeg', 0.92)).arrayBuffer());
  const larguraPt = 420;
  const alturaPt = Math.round((larguraPt * canvas.height) / canvas.width);

  const texto = new TextEncoder();
  const partes: Uint8Array[] = [];
  const posicoes: number[] = [];
  let tamanho = 0;
  const escrever = (dados: string | Uint8Array) => {
    const b = typeof dados === 'string' ? texto.encode(dados) : dados;
    partes.push(b);
    tamanho += b.length;
  };
  const objecto = (n: number, corpo: string | Uint8Array[]) => {
    posicoes[n] = tamanho;
    escrever(`${n} 0 obj\n`);
    if (typeof corpo === 'string') escrever(corpo);
    else corpo.forEach(escrever);
    escrever('\nendobj\n');
  };

  escrever('%PDF-1.4\n');
  objecto(1, '<< /Type /Catalog /Pages 2 0 R >>');
  objecto(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  objecto(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${larguraPt} ${alturaPt}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  objecto(4, [
    `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    jpeg,
    '\nendstream',
  ].map((p) => (typeof p === 'string' ? texto.encode(p) : p)));
  const conteudo = `q ${larguraPt} 0 0 ${alturaPt} 0 0 cm /Im0 Do Q`;
  objecto(5, `<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`);

  const inicioXref = tamanho;
  let xref = `xref\n0 6\n0000000000 65535 f \n`;
  for (let n = 1; n <= 5; n++) xref += `${String(posicoes[n]).padStart(10, '0')} 00000 n \n`;
  escrever(`${xref}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${inicioXref}\n%%EOF`);
  return new Blob(partes as BlobPart[], { type: 'application/pdf' });
}

export function descarregar(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** O telemóvel (e alguns computadores) consegue partilhar ficheiros directamente para o WhatsApp, email, etc.? */
export function podePartilharFicheiros(): boolean {
  try {
    if (typeof navigator === 'undefined' || !navigator.share || !navigator.canShare) return false;
    return navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
}

export async function partilharFicheiro(blob: Blob, nome: string, titulo: string, texto: string) {
  const ficheiro = new File([blob], nome, { type: blob.type });
  await navigator.share({ files: [ficheiro], title: titulo, text: texto });
}
