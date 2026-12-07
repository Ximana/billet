import type { Metadata } from 'next';
import { FormularioCriarEvento } from '@/componentes/eventos/FormularioCriarEvento';
import { exigirVerificadoPagina } from '@/servidor/autenticacao/sessao';
import { listarCategorias } from '@/servidor/servicos/categorias';

export const metadata: Metadata = { title: 'A criar evento' };

export default async function PaginaCriarEvento() {
  await exigirVerificadoPagina('/vender/criar');
  const categorias = await listarCategorias();
  return (
    <section className="contentor contentor--gestao">
      <h1 className="titulo-pilula">A CRIAR EVENTO</h1>
      <FormularioCriarEvento categorias={categorias} />
    </section>
  );
}
