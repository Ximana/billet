import type { Metadata } from 'next';
import { FormularioCampanha } from '@/componentes/publicidade/FormularioCampanha';
import { exigirVerificadoPagina } from '@/servidor/autenticacao/sessao';
import { listarCategorias } from '@/servidor/servicos/categorias';
import { listarInfluenciadores } from '@/servidor/servicos/influenciadores';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Criar campanha') };
}

export default async function PaginaCriarCampanha({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  await exigirVerificadoPagina('/publicitar/criar');
  const [categorias, influenciadores] = await Promise.all([listarCategorias(), listarInfluenciadores()]);
  return (
    <section className="contentor pub">
      <h1 className="titulo-pilula">{t('CRIAR CAMPANHA')}</h1>
      <FormularioCampanha categorias={categorias} influenciadores={influenciadores} />
    </section>
  );
}
