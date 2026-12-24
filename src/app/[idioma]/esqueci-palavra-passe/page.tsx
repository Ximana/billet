import type { Metadata } from 'next';
import { FormularioRecuperacao } from '@/componentes/autenticacao/FormularioRecuperacao';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Recuperar palavra-passe') };
}

export default function PaginaEsqueciPalavraPasse() {
  return <section className="contentor"><FormularioRecuperacao modo="pedir" /></section>;
}
