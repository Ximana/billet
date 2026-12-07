import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ResultadosEventos } from '@/componentes/eventos/ResultadosEventos';
import { EsqueletoGrelha } from '@/componentes/ui/Esqueletos';
import { lerPagina } from '@/utilitarios/paginacao';

export const metadata: Metadata = { title: 'Eventos em destaque', description: 'Os eventos que não pode perder.' };

export default async function PaginaDestaques({ searchParams }: { searchParams: Promise<{ pagina?: string }> }) {
  const { pagina } = await searchParams;
  const n = lerPagina(pagina);
  return (
    <section className="contentor">
      <h1 className="titulo-seccao">Eventos em destaque</h1>
      <p className="migalhas">Os eventos que não pode perder.</p>
      {/* O título aparece logo; a lista chega por streaming e vem da cache partilhada (60 s). */}
      <Suspense key={n} fallback={<EsqueletoGrelha />}>
        <ResultadosEventos destaque pagina={n} caminho="/destaques" vazio="Ainda não há eventos em destaque." />
      </Suspense>
    </section>
  );
}
