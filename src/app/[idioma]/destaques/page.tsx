import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ResultadosEventos } from '@/componentes/eventos/ResultadosEventos';
import { EsqueletoGrelha } from '@/componentes/ui/Esqueletos';
import { lerPagina } from '@/utilitarios/paginacao';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Eventos em destaque'), description: t('Os eventos que não pode perder.') };
}

export default async function PaginaDestaques({ params, searchParams }: { searchParams: Promise<{ pagina?: string }> } & { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const { pagina } = await searchParams;
  const n = lerPagina(pagina);
  return (
    <section className="contentor">
      <h1 className="titulo-seccao">{t('Eventos em destaque')}</h1>
      <p className="migalhas">{t('Os eventos que não pode perder.')}</p>
      {/* O título aparece logo; a lista chega por streaming e vem da cache partilhada (60 s). */}
      <Suspense key={n} fallback={<EsqueletoGrelha />}>
        <ResultadosEventos destaque pagina={n} caminho="/destaques" vazio={t('Ainda não há eventos em destaque.')} />
      </Suspense>
    </section>
  );
}
