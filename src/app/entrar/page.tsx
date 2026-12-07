import type { Metadata } from 'next';
import { Suspense } from 'react';
import { FormularioAutenticacao } from '@/componentes/autenticacao/FormularioAutenticacao';

export const metadata: Metadata = { title: 'Entrar' };

export default function PaginaEntrar() {
  return (
    <section className="contentor">
      <Suspense fallback={null}>
        <FormularioAutenticacao modo="entrar" />
      </Suspense>
    </section>
  );
}
