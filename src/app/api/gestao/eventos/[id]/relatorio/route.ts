import { exigirUtilizador } from '@/servidor/autenticacao/sessao';
import { ErroAplicacao } from '@/servidor/erros';
import { manipulador } from '@/servidor/http';
import { dadosRelatorio, gerarRelatorioCsv, nomeFicheiroRelatorio } from '@/servidor/servicos/eventos';
import { gerarPdf } from '@/servidor/relatorios/pdf';
import { gerarXlsx } from '@/servidor/relatorios/xlsx';
import { idiomaDoPedido } from '@/i18n/servidor';

export const dynamic = 'force-dynamic';

const SEM_CACHE = 'no-store';

/** `?formato=pdf | xlsx | csv` (por omissão, pdf). */
export const GET = manipulador<{ id: string }>(async (req, { id }) => {
  const utilizador = await exigirUtilizador();
  const formato = (new URL(req.url).searchParams.get('formato') ?? 'pdf').toLowerCase();

  if (formato === 'csv') {
    const { nome, csv } = await gerarRelatorioCsv(id, utilizador.id, idiomaDoPedido(req), utilizador.papel === 'ADMIN');
    return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${nome}"`, 'Cache-Control': SEM_CACHE } });
  }
  if (formato !== 'pdf' && formato !== 'xlsx') throw new ErroAplicacao('Formato inválido. Use pdf, xlsx ou csv.', 400);

  const dados = await dadosRelatorio(id, utilizador.id, utilizador.papel === 'ADMIN');
  const corpo = formato === 'pdf' ? gerarPdf(dados, idiomaDoPedido(req)) : gerarXlsx(dados, idiomaDoPedido(req));
  const tipo = formato === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  return new Response(new Uint8Array(corpo), {
    headers: { 'Content-Type': tipo, 'Content-Disposition': `attachment; filename="${nomeFicheiroRelatorio(dados, formato)}"`, 'Cache-Control': SEM_CACHE },
  });
});
