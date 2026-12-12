import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { registarPublicacaoRedes } from '@/servidor/servicos/campanhas';

/** Regista mais uma publicação feita nas redes sociais da Billet. */
export const POST = manipulador<{ id: string }>(async (_req, { id }) => {
  await exigirAdmin();
  await registarPublicacaoRedes(id);
  return json({ ok: true });
});
