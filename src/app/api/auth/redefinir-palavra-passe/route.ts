import { ip, json, lerJson, manipulador } from '@/servidor/http';
import { limitar } from '@/servidor/limitador';
import { redefinirPalavraPasse } from '@/servidor/servicos/utilizadores';
import { esquemaRedefinicao } from '@/servidor/validacao/esquemas';

export const POST = manipulador(async (req) => {
  await limitar(`redefinir:${ip(req)}`, 10, 15 * 60_000);
  const { token, palavraPasse } = esquemaRedefinicao.parse(await lerJson(req));
  await redefinirPalavraPasse(token, palavraPasse);
  return json({ ok: true });
});
