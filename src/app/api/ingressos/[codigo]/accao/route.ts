import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { pedirReembolso } from '@/servidor/servicos/anulacoes';
import { transferirIngresso } from '@/servidor/servicos/ingressos';
import { esquemaIngressoAccao } from '@/servidor/validacao/esquemas';

export const POST = manipulador<{ codigo: string }>(async (req, { codigo }) => {
  const u = await exigirUtilizadorVerificado();
  const d = esquemaIngressoAccao.parse(await lerJson(req));
  if (d.accao === 'TRANSFERIR') await transferirIngresso(u.id, codigo, d.email);
  else await pedirReembolso(u.id, codigo);
  return json({ ok: true });
});
