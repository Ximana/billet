import { limitar } from '@/servidor/limitador';
import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { ErroAplicacao } from '@/servidor/erros';
import { json, manipulador } from '@/servidor/http';
import { guardarPerfil, obterMeuPerfil } from '@/servidor/servicos/influenciadores';
import { esquemaInfluenciador } from '@/servidor/validacao/esquemas';

export const dynamic = 'force-dynamic';

export const GET = manipulador(async () => {
  const u = await exigirUtilizadorVerificado();
  return json(await obterMeuPerfil(u.id));
});

/** Cadastro/edição do perfil: multipart com `dados` (JSON) e `foto` (opcional). */
export const POST = manipulador(async (req) => {
  const u = await exigirUtilizadorVerificado();
  await limitar(`perfil-influenciador:${u.id}`, 15, 60 * 60_000);
  const form = await req.formData();
  let bruto: unknown;
  try {
    bruto = JSON.parse(String(form.get('dados') ?? ''));
  } catch {
    throw new ErroAplicacao('Dados inválidos.', 400);
  }
  const foto = form.get('foto');
  return json(await guardarPerfil(u.id, esquemaInfluenciador.parse(bruto), foto instanceof File && foto.size > 0 ? foto : null), 201);
});
