import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { registar } from '@/servidor/registo';
import { decidirAlteracao } from '@/servidor/servicos/edicao';
import { esquemaAlteracao } from '@/servidor/validacao/esquemas';

export const POST = manipulador<{ id: string }>(async (req, p) => {
  const admin = await exigirAdmin();
  const d = esquemaAlteracao.parse(await lerJson(req));
  await decidirAlteracao(p.id, d.aprovar, d.motivo);
  await registar(admin, d.aprovar ? 'evento.alteracao-aprovada' : 'evento.alteracao-recusada', p.id, d.motivo);
  return json({ ok: true });
});
