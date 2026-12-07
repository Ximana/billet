import { exigirUtilizador } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { listarMeusIngressos } from '@/servidor/servicos/ingressos';

export const dynamic = 'force-dynamic';

export const GET = manipulador(async () => {
  const utilizador = await exigirUtilizador();
  return json(await listarMeusIngressos(utilizador.id));
});
