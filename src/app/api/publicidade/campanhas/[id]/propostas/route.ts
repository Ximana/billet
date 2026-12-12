import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { adicionarPropostas } from '@/servidor/servicos/campanhas';
import { esquemaNovasPropostas } from '@/servidor/validacao/esquemas';

/** Convida mais influenciadores para uma campanha existente. */
export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  const u = await exigirUtilizadorVerificado();
  const { influenciadores } = esquemaNovasPropostas.parse(await lerJson(req));
  await adicionarPropostas(id, u.id, influenciadores);
  return json({ ok: true }, 201);
});
