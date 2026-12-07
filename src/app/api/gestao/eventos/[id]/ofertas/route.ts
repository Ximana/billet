import { exigirUtilizador } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { oferecerIngressos } from '@/servidor/servicos/eventos';
import { esquemaOferta } from '@/servidor/validacao/esquemas';

export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  const utilizador = await exigirUtilizador();
  const oferta = esquemaOferta.parse(await lerJson(req));
  await oferecerIngressos(id, utilizador.id, oferta);
  return json({ ok: true }, 201);
});
