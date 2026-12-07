import type { Metadata } from 'next';
import Link from 'next/link';
import { ConfirmarEmail } from '@/componentes/autenticacao/ConfirmarEmail';
import { ReenviarVerificacao } from '@/componentes/autenticacao/ReenviarVerificacao';
import { obterUtilizadorActual } from '@/servidor/autenticacao/sessao';

export const metadata: Metadata = { title: 'Confirmar email', robots: { index: false } };

export default async function PaginaVerificarEmail({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (token) return <section className="contentor"><ConfirmarEmail token={token} /></section>;

  const utilizador = await obterUtilizadorActual();
  return (
    <section className="contentor pagina-centrada">
      {!utilizador ? (
        <>
          <h1>Confirme o seu email</h1>
          <p>Inicie sessão para ver o estado da sua conta.</p>
          <Link href="/entrar?proximo=/verificar-email" className="botao botao--amarelo">Entrar</Link>
        </>
      ) : utilizador.emailVerificado ? (
        <>
          <h1>Email já confirmado</h1>
          <p>A sua conta está pronta a usar.</p>
          <Link href="/categorias" className="botao botao--amarelo">Explorar eventos</Link>
        </>
      ) : (
        <>
          <h1>Confirme o seu email</h1>
          <p>Enviámos uma ligação de confirmação para <strong>{utilizador.email}</strong>. Verifique também a pasta de spam.</p>
          <ReenviarVerificacao />
        </>
      )}
    </section>
  );
}
