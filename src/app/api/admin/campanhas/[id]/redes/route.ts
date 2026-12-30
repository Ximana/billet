import { registar } from '@/servidor/registo';
import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { registarPublicacaoRedes } from '@/servidor/servicos/campanhas';

/** Regista mais uma publicação feita nas redes sociais da Billet. */
export const POST = manipulador<{ id: string }>(async (_req, { id }) => {
  const admin = await exigirAdmin();
  await registarPublicacaoRedes(id);
  await registar(admin, 'campanha.publicacao', id);
  return json({ ok: true });
});
