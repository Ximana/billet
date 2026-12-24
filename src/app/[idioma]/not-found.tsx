'use client';

import Link from 'next/link';
import { useT } from '@/i18n/cliente';

export default function NaoEncontrado() {
  const t = useT();
  return (
    <section className="contentor pagina-centrada">
      <h1>{t('Página não encontrada')}</h1>
      <p>{t('A página que procura não existe ou foi movida.')}</p>
      <Link href="/" className="botao botao--amarelo">{t('Voltar ao início')}</Link>
    </section>
  );
}
