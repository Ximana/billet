import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ResultadosEventos } from '@/componentes/eventos/ResultadosEventos';
import { EsqueletoGrelha } from '@/componentes/ui/Esqueletos';
import { categoriaEmCache } from '@/servidor/cache/consultas';
import { lerPagina } from '@/utilitarios/paginacao';
import { tradutor } from '@/i18n/traduzir';

type Props = { params: Promise<{ idioma: string; slug: string }>; searchParams: Promise<{ pagina?: string }> };

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { slug } = await params;
  return { title: (await categoriaEmCache(slug))?.nome ?? tradutor((await params).idioma)('Categoria') };
}

export default async function PaginaCategoria({ params, searchParams }: Props) {
  const { idioma } = await params; const t = tradutor(idioma);
  const [{ slug }, { pagina }] = await Promise.all([params, searchParams]);
  const categoria = await categoriaEmCache(slug);
  if (!categoria) notFound();
  const n = lerPagina(pagina);

  return (
    <section className="contentor">
      <p className="migalhas"><Link href="/categorias">{t('Categorias')}</Link> / {t(categoria.nome)}</p>
      <h1 className="titulo-seccao">{t(categoria.nome)}</h1>
      <Suspense key={n} fallback={<EsqueletoGrelha />}>
        <ResultadosEventos categoria={slug} pagina={n} caminho={`/categorias/${slug}`} vazio={t('Ainda não há eventos publicados nesta categoria.')} />
      </Suspense>
    </section>
  );
}
