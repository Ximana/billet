import { exigirUtilizador } from '@/servidor/autenticacao/sessao';
import { manipulador } from '@/servidor/http';
import { gerarRelatorioCsv } from '@/servidor/servicos/eventos';

export const dynamic = 'force-dynamic';

export const GET = manipulador<{ id: string }>(async (_req, { id }) => {
  const utilizador = await exigirUtilizador();
  const { nome, csv } = await gerarRelatorioCsv(id, utilizador.id);
  return new Response(csv, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${nome}"`, 'Cache-Control': 'no-store' },
  });
});
