import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ResultadosEventos } from '@/componentes/eventos/ResultadosEventos';
import { BarraPesquisa } from '@/componentes/ui/BarraPesquisa';
import { EsqueletoGrelha } from '@/componentes/ui/Esqueletos';
import { lerPagina } from '@/utilitarios/paginacao';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Pesquisa') };
}

export default async function PaginaPesquisa({ params, searchParams }: { searchParams: Promise<{ q?: string; pagina?: string }> } & { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const { q = '', pagina } = await searchParams;
  const n = lerPagina(pagina);
  return (
    <section className="contentor">
      <div className="barra-titulo">
        <h1 className="titulo-seccao">{q ? t('Resultados para «{q}»', { q }) : t('Todos os eventos')}</h1>
        <BarraPesquisa accao="/pesquisa" placeholder={t('Pesquisar por eventos, artistas, locais...')} valorInicial={q} />
      </div>
      {/* A barra de pesquisa aparece logo; os resultados chegam por streaming. */}
      <Suspense key={`${q}|${n}`} fallback={<EsqueletoGrelha />}>
        <ResultadosEventos idioma={idioma} termo={q || undefined} pagina={n} caminho="/pesquisa" vazio={t('Não encontrámos eventos. Experimente outro termo de pesquisa.')} />
      </Suspense>
    </section>
  );
}
