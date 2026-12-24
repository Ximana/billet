import type { Metadata } from 'next';
import { ListaIngressos } from '@/componentes/ingressos/ListaIngressos';
import { exigirSessaoPagina } from '@/servidor/autenticacao/sessao';
import { listarMeusIngressos } from '@/servidor/servicos/ingressos';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Meus ingressos') };
}

export default async function PaginaMeusIngressos({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const utilizador = await exigirSessaoPagina('/meus-ingressos');
  return (
    <section className="contentor">
      <h1 className="titulo-pilula">{t('MEUS INGRESSOS')}</h1>
      <ListaIngressos ingressos={await listarMeusIngressos(utilizador.id)} />
    </section>
  );
}
