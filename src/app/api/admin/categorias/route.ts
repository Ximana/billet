import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { registar } from '@/servidor/registo';
import { apagarCategoria, guardarCategoria, moverCategoria } from '@/servidor/servicos/gestaoCategorias';
import { esquemaCategoria } from '@/servidor/validacao/esquemas';

export const POST = manipulador(async (req) => {
  const admin = await exigirAdmin();
  const d = esquemaCategoria.parse(await lerJson(req));
  if (d.accao === 'GUARDAR') await guardarCategoria(d);
  else if (d.accao === 'MOVER') await moverCategoria(d.id, d.sentido);
  else await apagarCategoria(d.id);
  await registar(admin, `categoria.${d.accao.toLowerCase()}`, d.accao === 'GUARDAR' ? d.nome : d.id);
  return json({ ok: true });
});
