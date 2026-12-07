import type { Metadata } from 'next';
import { Suspense } from 'react';
import { FormularioAutenticacao } from '@/componentes/autenticacao/FormularioAutenticacao';

export const metadata: Metadata = { title: 'Registar' };

export default function PaginaRegistar() {
  return (
    <section className="contentor">
      <Suspense fallback={null}>
        <FormularioAutenticacao modo="registar" />
      </Suspense>
    </section>
  );
}
