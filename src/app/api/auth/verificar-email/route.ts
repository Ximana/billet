import { ip, json, lerJson, manipulador } from '@/servidor/http';
import { limitar } from '@/servidor/limitador';
import { verificarEmail } from '@/servidor/servicos/utilizadores';
import { esquemaVerificacao } from '@/servidor/validacao/esquemas';

/** POST (e não GET) para que verificadores de ligações nos clientes de email não consumam o token. */
export const POST = manipulador(async (req) => {
  await limitar(`verificar:${ip(req)}`, 20, 15 * 60_000);
  const { token } = esquemaVerificacao.parse(await lerJson(req));
  await verificarEmail(token);
  return json({ ok: true });
});
