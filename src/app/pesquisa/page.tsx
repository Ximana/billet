import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ResultadosEventos } from '@/componentes/eventos/ResultadosEventos';
import { BarraPesquisa } from '@/componentes/ui/BarraPesquisa';
import { EsqueletoGrelha } from '@/componentes/ui/Esqueletos';
import { lerPagina } from '@/utilitarios/paginacao';

export const metadata: Metadata = { title: 'Pesquisa' };

export default async function PaginaPesquisa({ searchParams }: { searchParams: Promise<{ q?: string; pagina?: string }> }) {
  const { q = '', pagina } = await searchParams;
  const n = lerPagina(pagina);
  return (
    <section className="contentor">
      <div className="barra-titulo">
        <h1 className="titulo-seccao">{q ? `Resultados para «${q}»` : 'Todos os eventos'}</h1>
        <BarraPesquisa accao="/pesquisa" placeholder="Pesquisar por eventos, artistas, locais..." valorInicial={q} />
      </div>
      {/* A barra de pesquisa aparece logo; os resultados chegam por streaming. */}
      <Suspense key={`${q}|${n}`} fallback={<EsqueletoGrelha />}>
        <ResultadosEventos termo={q || undefined} pagina={n} caminho="/pesquisa" vazio="Não encontrámos eventos. Experimente outro termo de pesquisa." />
      </Suspense>
    </section>
  );
}
