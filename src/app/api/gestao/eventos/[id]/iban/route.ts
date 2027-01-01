import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { registar } from '@/servidor/registo';
import { alterarIban } from '@/servidor/servicos/edicao';
import { esquemaIban } from '@/servidor/validacao/esquemas';

export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  const u = await exigirUtilizadorVerificado();
  const { iban } = esquemaIban.parse(await lerJson(req));
  await alterarIban(id, u, iban);
  await registar(u, 'evento.iban', id);
  return json({ ok: true });
});
