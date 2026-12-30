import type { Metadata } from 'next';
import { Suspense } from 'react';
import { FormularioAutenticacao } from '@/componentes/autenticacao/FormularioAutenticacao';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Registar') };
}

export default function PaginaRegistar() {
  return (
    <section className="contentor">
      <Suspense fallback={<div className="autenticacao autenticacao--reserva" aria-hidden="true" />}>
        <FormularioAutenticacao modo="registar" />
      </Suspense>
    </section>
  );
}
