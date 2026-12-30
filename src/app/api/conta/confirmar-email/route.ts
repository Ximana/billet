import { json, lerJson, manipulador } from '@/servidor/http';
import { confirmarAlteracaoEmail } from '@/servidor/servicos/conta';
import { esquemaVerificacao } from '@/servidor/validacao/esquemas';

export const POST = manipulador(async (req) => {
  await confirmarAlteracaoEmail(esquemaVerificacao.parse(await lerJson(req)).token);
  return json({ ok: true });
});
