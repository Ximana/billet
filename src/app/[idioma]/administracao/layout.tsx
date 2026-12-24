import type { Metadata } from 'next';
import { NavegacaoAdmin } from '@/componentes/administracao/NavegacaoAdmin';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { contarPendencias } from '@/servidor/servicos/administracao';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: { default: t('Administração'), template: `%s | ${t('Administração')}` }, robots: { index: false } };
}

export default async function LayoutAdministracao({ params, children }: { children: React.ReactNode } & { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  await exigirAdminPagina('/administracao');
  const p = await contarPendencias();
  return (
    <section className="contentor">
      <h1 className="titulo-pilula">{t('ADMINISTRAÇÃO')}</h1>
      <NavegacaoAdmin pendentes={p.eventos} reembolsos={p.reembolsos} campanhas={p.campanhas} influenciadores={p.influenciadores} lugares={p.lugares} />
      {children}
    </section>
  );
}
