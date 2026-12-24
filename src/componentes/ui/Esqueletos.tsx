'use client';


import { useT } from '@/i18n/cliente';/** Blocos de carregamento (skeletons): ocupam o espaço final do conteúdo, por isso não há saltos de layout. */
export function Esqueleto({ altura = '1rem', largura = '100%', raio = '8px' }: { altura?: string; largura?: string; raio?: string }) {
  return <span className="esqueleto" style={{ height: altura, width: largura, borderRadius: raio }} aria-hidden="true" />;
}

export function EsqueletoGrelha({ n = 8, className = '' }: { n?: number; className?: string }) {
  const t = useT();
  return (
    <div className={`grelha-eventos ${className}`.trim()} role="status" aria-label={t('A carregar eventos')}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="esqueleto-cartao">
          <span className="esqueleto" style={{ aspectRatio: '4 / 5', borderRadius: 12 }} aria-hidden="true" />
          <Esqueleto altura=".9rem" largura="80%" />
          <Esqueleto altura=".75rem" largura="55%" />
        </div>
      ))}
    </div>
  );
}

export function EsqueletoTabela({ linhas = 6 }: { linhas?: number }) {
  const t = useT();
  return (
    <div role="status" aria-label={t('A carregar')} className="esqueleto-tabela">
      {Array.from({ length: linhas }, (_, i) => <Esqueleto key={i} altura="2.4rem" raio="12px" />)}
    </div>
  );
}

export function EsqueletoPagina() {
  const t = useT();
  return (
    <section className="contentor" role="status" aria-label={t('A carregar')}>
      <Esqueleto altura="2.2rem" largura="min(100%, 420px)" raio="12px" />
      <div style={{ height: '1.5rem' }} />
      <EsqueletoGrelha />
    </section>
  );
}
