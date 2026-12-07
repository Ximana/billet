import type { Metadata } from 'next';
import Link from 'next/link';
import { FormularioRecuperacao } from '@/componentes/autenticacao/FormularioRecuperacao';

export const metadata: Metadata = { title: 'Nova palavra-passe', robots: { index: false } };

export default async function PaginaRedefinirPalavraPasse({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <section className="contentor pagina-centrada">
        <h1>Ligação inválida</h1>
        <p>Peça uma nova ligação de recuperação.</p>
        <Link href="/esqueci-palavra-passe" className="botao botao--amarelo">Recuperar palavra-passe</Link>
      </section>
    );
  }
  return <section className="contentor"><FormularioRecuperacao modo="redefinir" token={token} /></section>;
}
