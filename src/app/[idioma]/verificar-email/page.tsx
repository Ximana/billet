import type { Metadata } from 'next';
import Link from 'next/link';
import { ConfirmarEmail } from '@/componentes/autenticacao/ConfirmarEmail';
import { ReenviarVerificacao } from '@/componentes/autenticacao/ReenviarVerificacao';
import { obterUtilizadorActual } from '@/servidor/autenticacao/sessao';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Confirmar email'), robots: { index: false } };
}

export default async function PaginaVerificarEmail({ params, searchParams }: { searchParams: Promise<{ token?: string }> } & { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const { token } = await searchParams;
  if (token) return <section className="contentor"><ConfirmarEmail token={token} /></section>;

  const utilizador = await obterUtilizadorActual();
  return (
    <section className="contentor pagina-centrada">
      {!utilizador ? (
        <>
          <h1>{t('Confirme o seu email')}</h1>
          <p>{t('Inicie sessão para ver o estado da sua conta.')}</p>
          <Link href="/entrar?proximo=/verificar-email" className="botao botao--amarelo">{t('Entrar')}</Link>
        </>
      ) : utilizador.emailVerificado ? (
        <>
          <h1>{t('Email já confirmado')}</h1>
          <p>{t('A sua conta está pronta a usar.')}</p>
          <Link href="/categorias" className="botao botao--amarelo">{t('Explorar eventos')}</Link>
        </>
      ) : (
        <>
          <h1>{t('Confirme o seu email')}</h1>
          <p>{t('Enviámos uma ligação de confirmação para')}{' '}<strong>{utilizador.email}</strong>{t('. Verifique também a pasta de spam.')}</p>
          <ReenviarVerificacao />
        </>
      )}
    </section>
  );
}
