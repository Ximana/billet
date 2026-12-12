import type { Metadata } from 'next';
import { NavegacaoAdmin } from '@/componentes/administracao/NavegacaoAdmin';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { contarPendencias } from '@/servidor/servicos/administracao';

export const metadata: Metadata = { title: { default: 'Administração', template: '%s | Administração' }, robots: { index: false } };

export default async function LayoutAdministracao({ children }: { children: React.ReactNode }) {
  await exigirAdminPagina('/administracao');
  const p = await contarPendencias();
  return (
    <section className="contentor">
      <h1 className="titulo-pilula">ADMINISTRAÇÃO</h1>
      <NavegacaoAdmin pendentes={p.eventos} reembolsos={p.reembolsos} campanhas={p.campanhas} influenciadores={p.influenciadores} lugares={p.lugares} />
      {children}
    </section>
  );
}
