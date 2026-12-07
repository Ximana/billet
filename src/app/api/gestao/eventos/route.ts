import { exigirUtilizador } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { listarEventosGeridos } from '@/servidor/servicos/eventos';

export const dynamic = 'force-dynamic';

export const GET = manipulador(async () => {
  const utilizador = await exigirUtilizador();
  return json(await listarEventosGeridos(utilizador.id));
});
