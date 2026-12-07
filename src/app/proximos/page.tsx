import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ResultadosEventos } from '@/componentes/eventos/ResultadosEventos';
import { EsqueletoGrelha } from '@/componentes/ui/Esqueletos';
import { lerPagina } from '@/utilitarios/paginacao';

export const metadata: Metadata = { title: 'Próximos eventos', description: 'Tudo o que vem aí, por ordem de data.' };

export default async function PaginaProximos({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
  const { pagina } = await searchParams;
  const n = lerPagina(pagina);
  return (
    <section className="contentor">
      <h1 className="titulo-seccao">Próximos eventos</h1>
      <p className="migalhas">Tudo o que vem aí, por ordem de data.</p>
      {/* O título aparece logo; a lista chega por streaming e vem da cache partilhada (60 s). */}
      <Suspense key={n} fallback={<EsqueletoGrelha />}>
        <ResultadosEventos futuros pagina={n} caminho="/proximos" vazio="Não há próximos eventos de momento." />
      </Suspense>
    </section>
  );
}
