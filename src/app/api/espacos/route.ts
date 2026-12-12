import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, lerDadosMultipart, manipulador } from '@/servidor/http';
import { criarEspaco } from '@/servidor/servicos/espacos';
import { esquemaEspaco } from '@/servidor/validacao/esquemas';

export const dynamic = 'force-dynamic';

/** Cadastra um espaço (fica em análise): multipart com `dados` (JSON) e `imagens` (1 a 8 ficheiros). */
export const POST = manipulador(async (req) => {
  const u = await exigirUtilizadorVerificado();
  const { dados, ficheiros } = await lerDadosMultipart(req, 'imagens');
  const e = await criarEspaco(u.id, esquemaEspaco.parse(dados), ficheiros);
  return json({ id: e.id, estado: e.estado }, 201);
});
