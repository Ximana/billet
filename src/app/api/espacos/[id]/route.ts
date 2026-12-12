import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, lerDadosMultipart, lerJson, manipulador } from '@/servidor/http';
import { actualizarEspaco, alterarEstadoMeuEspaco } from '@/servidor/servicos/espacos';
import { esquemaEspaco, esquemaEstadoEspaco } from '@/servidor/validacao/esquemas';

export const dynamic = 'force-dynamic';

/** Edita o espaço (multipart como na criação; `imagensManter` lista as fotos que ficam). */
export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  const u = await exigirUtilizadorVerificado();
  const { dados, ficheiros } = await lerDadosMultipart(req, 'imagens');
  const e = await actualizarEspaco(id, u.id, esquemaEspaco.parse(dados), ficheiros);
  return json({ id: e.id, estado: e.estado });
});

/** Arquivar ou reactivar. */
export const PATCH = manipulador<{ id: string }>(async (req, { id }) => {
  const u = await exigirUtilizadorVerificado();
  const { accao } = esquemaEstadoEspaco.parse(await lerJson(req));
  await alterarEstadoMeuEspaco(id, u.id, accao);
  return json({ ok: true });
});
