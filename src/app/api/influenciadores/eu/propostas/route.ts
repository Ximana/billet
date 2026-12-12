import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { listarPropostasInfluenciador } from '@/servidor/servicos/campanhas';

export const dynamic = 'force-dynamic';

export const GET = manipulador(async () => {
  const u = await exigirUtilizadorVerificado();
  return json(await listarPropostasInfluenciador(u.id));
});
