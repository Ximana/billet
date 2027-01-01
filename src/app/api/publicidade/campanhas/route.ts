import { limitar } from '@/servidor/limitador';
import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { ErroAplicacao } from '@/servidor/erros';
import { json, manipulador } from '@/servidor/http';
import { criarCampanha, listarMinhasCampanhas } from '@/servidor/servicos/campanhas';
import { esquemaCampanha } from '@/servidor/validacao/esquemas';

export const dynamic = 'force-dynamic';

export const GET = manipulador(async () => {
  const u = await exigirUtilizadorVerificado();
  return json(await listarMinhasCampanhas(u.id));
});

/** Cria a campanha (fica a aguardar pagamento): multipart com `dados` (JSON) e `imagem`. */
export const POST = manipulador(async (req) => {
  const u = await exigirUtilizadorVerificado();
  await limitar(`criar-campanha:${u.id}`, 15, 60 * 60_000);
  const form = await req.formData();
  let bruto: unknown;
  try {
    bruto = JSON.parse(String(form.get('dados') ?? ''));
  } catch {
    throw new ErroAplicacao('Dados inválidos.', 400);
  }
  const imagem = form.get('imagem');
  const c = await criarCampanha(u.id, esquemaCampanha.parse(bruto), imagem instanceof File && imagem.size > 0 ? imagem : null);
  return json({ id: c.id, estado: c.estado }, 201);
});
