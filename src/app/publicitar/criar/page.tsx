import type { Metadata } from 'next';
import { FormularioCampanha } from '@/componentes/publicidade/FormularioCampanha';
import { exigirVerificadoPagina } from '@/servidor/autenticacao/sessao';
import { listarCategorias } from '@/servidor/servicos/categorias';
import { listarInfluenciadores } from '@/servidor/servicos/influenciadores';

export const metadata: Metadata = { title: 'Criar campanha' };

export default async function PaginaCriarCampanha() {
  await exigirVerificadoPagina('/publicitar/criar');
  const [categorias, influenciadores] = await Promise.all([listarCategorias(), listarInfluenciadores()]);
  return (
    <section className="contentor pub">
      <h1 className="titulo-pilula">CRIAR CAMPANHA</h1>
      <FormularioCampanha categorias={categorias} influenciadores={influenciadores} />
    </section>
  );
}
