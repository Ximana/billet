import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LeitorEntrada } from '@/componentes/entrada/LeitorEntrada';
import { exigirSessaoPagina } from '@/servidor/autenticacao/sessao';
import { ErroAplicacao } from '@/servidor/erros';
import { obterEventoGerido } from '@/servidor/servicos/eventos';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Entrada do evento') };
}

export default async function PaginaEntrada({ params }: { params: Promise<{ idioma: string; id: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const { id } = await params;
  const utilizador = await exigirSessaoPagina(`/vender/gerir/${id}/entrada`);
  let titulo: string;
  try {
    titulo = (await obterEventoGerido(id, utilizador.id, utilizador.papel === 'ADMIN')).titulo;
  } catch (e) {
    if (e instanceof ErroAplicacao) notFound();
    throw e;
  }
  return (
    <section className="contentor contentor--gestao">
      <p className="migalhas"><Link href="/vender/gerir">{t('Os meus eventos')}</Link> / <Link href={`/vender/gerir/${id}`}>{titulo}</Link> / {t('Entrada')}</p>
      <h1 className="titulo-pilula">ENTRADA</h1>
      <LeitorEntrada eventoId={id} />
    </section>
  );
}
