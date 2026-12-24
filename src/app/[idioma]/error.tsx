'use client';

import { useT } from '@/i18n/cliente';

export default function Erro({ reset }: { error: Error; reset: () => void }) {
  const t = useT();
  return (
    <section className="contentor pagina-centrada">
      <h1>{t('Algo correu mal')}</h1>
      <p>{t('Ocorreu um erro inesperado. Tente novamente.')}</p>
      <button type="button" className="botao botao--amarelo" onClick={reset}>{t('Tentar novamente')}</button>
    </section>
  );
}
