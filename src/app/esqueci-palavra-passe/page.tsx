import type { Metadata } from 'next';
import { FormularioRecuperacao } from '@/componentes/autenticacao/FormularioRecuperacao';

export const metadata: Metadata = { title: 'Recuperar palavra-passe' };

export default function PaginaEsqueciPalavraPasse() {
  return <section className="contentor"><FormularioRecuperacao modo="pedir" /></section>;
}
