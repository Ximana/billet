import { LOGO_ALTURA, LOGO_LARGURA, LOGO_PNG_BASE64 } from './logo';
import { linhasInfo } from './formato';
import type { DadosRelatorio } from './tipos';
import { criarZip } from './zip';
import type { Idioma } from '@/i18n/config';
import { traduzir } from '@/i18n/traduzir';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

// Estilos (índices em cellXfs)
const E = { normal: 0, negrito: 1, titulo: 2, cabEsq: 3, cabDir: 4, inteiro: 5, dinheiro: 6, totalInt: 7, totalDin: 8, totalEsq: 9, rodape: 10, rotuloNeg: 11 };

const ESTILOS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="${NS}">
<fonts count="5">
<font><sz val="10"/><name val="Arial"/></font>
<font><b/><sz val="10"/><name val="Arial"/></font>
<font><b/><sz val="14"/><name val="Arial"/></font>
<font><i/><sz val="9"/><color rgb="FFA6A6A6"/><name val="Arial"/></font>
<font><b/><sz val="10"/><name val="Arial"/></font>
</fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="3">
<border><left/><right/><top/><bottom/><diagonal/></border>
<border><left/><right/><top/><bottom style="medium"><color rgb="FFFFF200"/></bottom><diagonal/></border>
<border><left/><right/><top style="medium"><color rgb="FFFFF200"/></top><bottom style="medium"><color rgb="FFFFF200"/></bottom><diagonal/></border>
</borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="12">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>
<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="3" fontId="1" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>
<xf numFmtId="4" fontId="1" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

type Celula = { v: string | number | null; e?: number; rico?: { negrito: string; normal: string } };
const LETRAS = ['A', 'B', 'C', 'D'];

function celulaXml(ref: string, c: Celula): string {
  const e = c.e ? ` s="${c.e}"` : '';
  if (c.rico) {
    return `<c r="${ref}" t="inlineStr"${e}><is><r><rPr><b/><sz val="10"/><rFont val="Arial"/></rPr><t xml:space="preserve">${esc(c.rico.negrito)}</t></r><r><rPr><sz val="10"/><rFont val="Arial"/></rPr><t xml:space="preserve">${esc(c.rico.normal)}</t></r></is></c>`;
  }
  if (c.v === null || c.v === '') return `<c r="${ref}"${e}/>`;
  if (typeof c.v === 'number') return `<c r="${ref}"${e}><v>${c.v}</v></c>`;
  return `<c r="${ref}" t="inlineStr"${e}><is><t xml:space="preserve">${esc(c.v)}</t></is></c>`;
}

/** Relatório de vendas em Excel (.xlsx), com o logótipo da Billet. Os números são numéricos (somáveis). */
export function gerarXlsx(d: DadosRelatorio, idioma: Idioma = 'pt-AO'): Buffer {
  const t = (s: string) => traduzir(idioma, s);
  const linhas: { alt?: number; celulas: Celula[]; juntar?: string }[] = [];
  const vazias = (n: number) => { for (let i = 0; i < n; i++) linhas.push({ celulas: [] }); };

  vazias(5); // espaço do logótipo (linhas 1–5)
  linhas.push({ celulas: [{ v: t('RESUMO DE VENDAS'), e: E.titulo }], alt: 22 });
  for (const l of linhasInfo(d, idioma)) {
    linhas.push({ celulas: [{ v: null, rico: { negrito: l.rotulo ? `${l.rotulo}: ` : '', normal: l.valor } }] });
  }
  vazias(1);
  linhas.push({ celulas: [{ v: t('TIPO'), e: E.cabEsq }, { v: t('INGRESSOS'), e: E.cabDir }, { v: t('PESSOAS'), e: E.cabDir }, { v: t('TOTAL (KZ)'), e: E.cabDir }] });
  for (const t of d.tipos) {
    linhas.push({ celulas: [{ v: t.nome.toUpperCase() }, { v: t.ingressos, e: E.inteiro }, { v: t.pessoas, e: E.inteiro }, { v: t.total, e: E.dinheiro }] });
  }
  linhas.push({ celulas: [{ v: t('TOTAL'), e: E.totalEsq }, { v: d.totais.ingressos, e: E.totalInt }, { v: d.totais.pessoas, e: E.totalInt }, { v: d.totais.total, e: E.totalDin }] });
  vazias(1);
  const pag = (rotulo: string, valor: number, ultimo = false) =>
    linhas.push({ celulas: [{ v: null }, { v: rotulo, e: ultimo ? E.totalEsq : E.rotuloNeg }, { v: null, e: ultimo ? E.totalEsq : 0 }, { v: valor, e: ultimo ? E.totalDin : E.dinheiro }], juntar: 'B:C' });
  pag(t('REFERÊNCIA'), d.pagamentos.referencia);
  pag(t('MULTICAIXA EXPRESS'), d.pagamentos.multicaixaExpress);
  pag(t('OFERTA'), d.pagamentos.oferta);
  pag(t('TOTAL EFECTIVO'), d.pagamentos.efectivo, true);
  vazias(3);
  linhas.push({ celulas: [{ v: t('GERADO PELA BILLET ANGOLA'), e: E.rodape }], juntar: 'A:D' });
  linhas.push({ celulas: [{ v: `${t('DATA DO RELATÓRIO')} ${d.geradoEm.data} | ${d.geradoEm.hora}`, e: E.rodape }], juntar: 'A:D' });

  const juntas: string[] = [];
  const linhasXml = linhas.map((l, i) => {
    const n = i + 1;
    if (l.juntar) { const [a, b] = l.juntar.split(':'); juntas.push(`${a}${n}:${b}${n}`); }
    if (l.celulas.length === 0 && !l.alt) return '';
    const cel = l.celulas.map((c, k) => celulaXml(`${LETRAS[k]}${n}`, c)).join('');
    return `<row r="${n}"${l.alt ? ` ht="${l.alt}" customHeight="1"` : ''}>${cel}</row>`;
  }).join('');

  const logoLarg = 210;
  const logoAlt = Math.round((LOGO_ALTURA * logoLarg) / LOGO_LARGURA);
  const cx = logoLarg * 9525;
  const cy = logoAlt * 9525;

  const folha = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="${NS}" xmlns:r="${REL}">
<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
<sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews>
<sheetFormatPr defaultRowHeight="15"/>
<cols><col min="1" max="1" width="40" customWidth="1"/><col min="2" max="3" width="16" customWidth="1"/><col min="4" max="4" width="22" customWidth="1"/></cols>
<sheetData>${linhasXml}</sheetData>
${juntas.length ? `<mergeCells count="${juntas.length}">${juntas.map((j) => `<mergeCell ref="${j}"/>`).join('')}</mergeCells>` : ''}
<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>
<pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/>
<drawing r:id="rId1"/>
</worksheet>`;

  const desenho = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>95250</xdr:rowOff></xdr:from><xdr:ext cx="${cx}" cy="${cy}"/>
<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Logótipo Billet" descr="Billet"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>
<xdr:blipFill><a:blip xmlns:r="${REL}" r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>
<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>
</xdr:wsDr>`;

  const cab = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const rels = (alvos: string) => `${cab}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${alvos}</Relationships>`;
  const ficheiros = [
    { nome: '[Content_Types].xml', texto: `${cab}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>` },
    { nome: '_rels/.rels', texto: rels(`<Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/>`) },
    { nome: 'xl/workbook.xml', texto: `${cab}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets><sheet name="Resumo de vendas" sheetId="1" r:id="rId1"/></sheets></workbook>` },
    { nome: 'xl/_rels/workbook.xml.rels', texto: rels(`<Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/>`) },
    { nome: 'xl/styles.xml', texto: ESTILOS },
    { nome: 'xl/worksheets/sheet1.xml', texto: folha },
    { nome: 'xl/worksheets/_rels/sheet1.xml.rels', texto: rels(`<Relationship Id="rId1" Type="${REL}/drawing" Target="../drawings/drawing1.xml"/>`) },
    { nome: 'xl/drawings/drawing1.xml', texto: desenho },
    { nome: 'xl/drawings/_rels/drawing1.xml.rels', texto: rels(`<Relationship Id="rId1" Type="${REL}/image" Target="../media/image1.png"/>`) },
  ].map((f) => ({ nome: f.nome, dados: Buffer.from(f.texto, 'utf8') }));

  return criarZip([...ficheiros, { nome: 'xl/media/image1.png', dados: Buffer.from(LOGO_PNG_BASE64, 'base64') }]);
}
