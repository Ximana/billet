import type { Metadata } from 'next';
import { ListaIngressos } from '@/componentes/ingressos/ListaIngressos';
import { exigirSessaoPagina } from '@/servidor/autenticacao/sessao';
import { Paginacao } from '@/componentes/ui/Paginacao';
import { lerPagina } from '@/utilitarios/paginacao';
import { contarMeusIngressos, listarMeusIngressos } from '@/servidor/servicos/ingressos';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Meus ingressos') };
}

export default async function PaginaMeusIngressos({ params, searchParams }: { params: Promise<{ idioma: string }>; searchParams: Promise<{ pagina?: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const utilizador = await exigirSessaoPagina('/meus-ingressos');
  const pagina = lerPagina((await searchParams).pagina);
  return (
    <section className="contentor">
      <h1 className="titulo-pilula">{t('MEUS INGRESSOS')}</h1>
      <ListaIngressos ingressos={await listarMeusIngressos(utilizador.id, pagina)} />
      <Paginacao pagina={pagina} paginas={await contarMeusIngressos(utilizador.id)} caminho="/meus-ingressos" />
    </section>
  );
}
