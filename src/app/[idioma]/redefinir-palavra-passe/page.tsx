import type { Metadata } from 'next';
import Link from 'next/link';
import { FormularioRecuperacao } from '@/componentes/autenticacao/FormularioRecuperacao';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Nova palavra-passe'), robots: { index: false } };
}

export default async function PaginaRedefinirPalavraPasse({ params, searchParams }: { searchParams: Promise<{ token?: string }> } & { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const { token } = await searchParams;
  if (!token) {
    return (
      <section className="contentor pagina-centrada">
        <h1>{t('Ligação inválida')}</h1>
        <p>{t('Peça uma nova ligação de recuperação.')}</p>
        <Link href="/esqueci-palavra-passe" className="botao botao--amarelo">{t('Recuperar palavra-passe')}</Link>
      </section>
    );
  }
  return <section className="contentor"><FormularioRecuperacao modo="redefinir" token={token} /></section>;
}
