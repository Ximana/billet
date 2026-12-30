import { registar } from '@/servidor/registo';
import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { marcarRepasse } from '@/servidor/servicos/campanhas';

/** Regista que o cachê (menos a comissão) foi repassado ao influenciador. */
export const POST = manipulador<{ id: string }>(async (_req, { id }) => {
  const admin = await exigirAdmin();
  await marcarRepasse(id);
  await registar(admin, 'repasse.influenciador', id);
  return json({ ok: true });
});
