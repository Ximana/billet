import { iniciarSessao } from '@/servidor/autenticacao/sessao';
import { ip, json, lerJson, manipulador } from '@/servidor/http';
import { limitar } from '@/servidor/limitador';
import { registarUtilizador } from '@/servidor/servicos/utilizadores';
import { esquemaRegisto } from '@/servidor/validacao/esquemas';

export const POST = manipulador(async (req) => {
  await limitar(`registar:${ip(req)}`, 10, 15 * 60_000);
  const dados = esquemaRegisto.parse(await lerJson(req));
  const utilizador = await registarUtilizador(dados);
  await iniciarSessao(utilizador);
  return json(utilizador, 201);
});
