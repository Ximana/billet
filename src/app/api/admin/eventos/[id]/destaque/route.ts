import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { registar } from '@/servidor/registo';
import { destacarEvento } from '@/servidor/servicos/administracao';
import { esquemaDestaque } from '@/servidor/validacao/esquemas';

export const POST = manipulador<{ id: string }>(async (req, p) => {
  const admin = await exigirAdmin();
  const { destaque } = esquemaDestaque.parse(await lerJson(req));
  await destacarEvento(p.id, destaque);
  await registar(admin, destaque ? 'evento.destacado' : 'evento.sem-destaque', p.id);
  return json({ ok: true });
});
