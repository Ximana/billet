import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { ErroAplicacao } from '@/servidor/erros';
import { json, manipulador } from '@/servidor/http';
import { registar } from '@/servidor/registo';
import { editarEvento } from '@/servidor/servicos/edicao';
import { esquemaEdicao } from '@/servidor/validacao/esquemas';

/** Edição: o mesmo formato multipart da criação. */
export const PATCH = manipulador<{ id: string }>(async (req, { id }) => {
  const u = await exigirUtilizadorVerificado();
  const form = await req.formData();
  let bruto: unknown;
  try {
    bruto = JSON.parse(String(form.get('dados') ?? ''));
  } catch {
    throw new ErroAplicacao('Dados do evento inválidos.', 400);
  }
  const principal = form.get('principal');
  const galeria = form.getAll('galeria').filter((f): f is File => f instanceof File && f.size > 0);
  const r = await editarEvento(id, u, esquemaEdicao.parse(bruto), principal instanceof File && principal.size > 0 ? principal : null, galeria);
  if (u.papel === 'ADMIN') await registar(u, 'evento.editado', id);
  return json(r);
});
