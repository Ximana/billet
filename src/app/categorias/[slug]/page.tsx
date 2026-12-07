import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ResultadosEventos } from '@/componentes/eventos/ResultadosEventos';
import { EsqueletoGrelha } from '@/componentes/ui/Esqueletos';
import { categoriaEmCache } from '@/servidor/cache/consultas';
import { lerPagina } from '@/utilitarios/paginacao';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ pagina?: string }> };

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { slug } = await params;
  return { title: (await categoriaEmCache(slug))?.nome ?? 'Categoria' };
}

export default async function PaginaCategoria({ params, searchParams }: Props) {
  const [{ slug }, { pagina }] = await Promise.all([params, searchParams]);
  const categoria = await categoriaEmCache(slug);
  if (!categoria) notFound();
  const n = lerPagina(pagina);

  return (
    <section className="contentor">
      <p className="migalhas"><Link href="/categorias">Categorias</Link> / {categoria.nome}</p>
      <h1 className="titulo-seccao">{categoria.nome}</h1>
      <Suspense key={n} fallback={<EsqueletoGrelha />}>
        <ResultadosEventos categoria={slug} pagina={n} caminho={`/categorias/${slug}`} vazio="Ainda não há eventos publicados nesta categoria." />
      </Suspense>
    </section>
  );
}
