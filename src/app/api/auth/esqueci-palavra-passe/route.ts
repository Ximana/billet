import { ip, json, lerJson, manipulador } from '@/servidor/http';
import { limitar } from '@/servidor/limitador';
import { pedirRedefinicao } from '@/servidor/servicos/utilizadores';
import { esquemaRecuperacao } from '@/servidor/validacao/esquemas';

/** Resposta sempre igual, exista ou não a conta (evita descobrir quem está registado). */
export const POST = manipulador(async (req) => {
  await limitar(`recuperar-ip:${ip(req)}`, 10, 15 * 60_000);
  const { email } = esquemaRecuperacao.parse(await lerJson(req));
  await limitar(`recuperar:${email}`, 3, 15 * 60_000);
  await pedirRedefinicao(email);
  return json({ ok: true });
});
