import { retirarVerificacao } from '@/servidor/servicos/administracao';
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

export const DELETE = manipulador<{ id: string }>(async (_req, { id }) => {
  const admin = await exigirAdmin();
  await retirarVerificacao(id);
  await registar(admin, 'utilizador.identidade-retirada', id);
  return json({ ok: true });
});
