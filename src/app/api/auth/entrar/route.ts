import { iniciarSessao } from '@/servidor/autenticacao/sessao';
import { ip, json, lerJson, manipulador } from '@/servidor/http';
import { limitar } from '@/servidor/limitador';
import { autenticarUtilizador } from '@/servidor/servicos/utilizadores';
import { esquemaEntrada } from '@/servidor/validacao/esquemas';

export const POST = manipulador(async (req) => {
  const { email, palavraPasse } = esquemaEntrada.parse(await lerJson(req));
  limitar(`entrar-ip:${ip(req)}`, 30, 15 * 60_000);
  limitar(`entrar:${ip(req)}:${email}`, 8, 15 * 60_000);
  const utilizador = await autenticarUtilizador(email, palavraPasse);
  await iniciarSessao(utilizador);
  return json(utilizador);
});
