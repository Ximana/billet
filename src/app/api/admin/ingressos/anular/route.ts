import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { registar } from '@/servidor/registo';
import { anularIngresso } from '@/servidor/servicos/anulacoes';
import { esquemaAnulacao } from '@/servidor/validacao/esquemas';

export const POST = manipulador(async (req) => {
  const admin = await exigirAdmin();
  const d = esquemaAnulacao.parse(await lerJson(req));
  await anularIngresso(d.codigo, d.motivo, d.reembolsar);
  await registar(admin, 'ingresso.anulado', d.codigo, d.motivo);
  return json({ ok: true });
});
