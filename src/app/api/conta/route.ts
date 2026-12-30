import { cookies } from 'next/headers';
import { exigirUtilizador, iniciarSessao, terminarSessao } from '@/servidor/autenticacao/sessao';
import { COOKIE_IDIOMA } from '@/i18n/config';
import { limitar } from '@/servidor/limitador';
import { json, lerJson, manipulador } from '@/servidor/http';
import { actualizarPerfil, alterarPalavraPasse, eliminarConta, exportarDados, pedirAlteracaoEmail } from '@/servidor/servicos/conta';
import { esquemaConta } from '@/servidor/validacao/esquemas';

export const GET = manipulador(async () => {
  const u = await exigirUtilizador();
  return json(await exportarDados(u.id), 200, { 'Content-Disposition': 'attachment; filename="billet-os-meus-dados.json"', 'Cache-Control': 'no-store' });
});

export const POST = manipulador(async (req) => {
  const u = await exigirUtilizador();
  await limitar(`conta:${u.id}`, 15, 15 * 60_000);
  const d = esquemaConta.parse(await lerJson(req));
  if (d.accao === 'PERFIL') {
    await actualizarPerfil(u.id, { nome: d.nome, contacto: d.contacto, idioma: d.idioma });
    await iniciarSessao({ ...u, nome: d.nome, contacto: d.contacto });
    (await cookies()).set(COOKIE_IDIOMA, d.idioma, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
  } else if (d.accao === 'PALAVRA_PASSE') {
    await alterarPalavraPasse(u.id, d.actual, d.nova);
    await iniciarSessao(u);
  } else if (d.accao === 'EMAIL') {
    await pedirAlteracaoEmail(u.id, d.email, d.actual);
  } else {
    await eliminarConta(u.id, d.actual);
    await terminarSessao();
  }
  return json({ ok: true });
});
