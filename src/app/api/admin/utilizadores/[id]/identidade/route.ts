import { registar } from '@/servidor/registo';
import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { verificarIdentidade } from '@/servidor/servicos/repasses';

export const POST = manipulador<{ id: string }>(async (_req, { id }) => {
  const admin = await exigirAdmin();
  await verificarIdentidade(id);
  await registar(admin, 'utilizador.identidade', id);
  return json({ ok: true });
});
