import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CartazEvento } from '@/componentes/eventos/CartazEvento';
import { obterAnuncio } from '@/servidor/servicos/campanhas';
import { formatarPeriodoExtenso } from '@/utilitarios/formatar';

export const revalidate = 60;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await obterAnuncio((await params).id);
  return a ? { title: a.titulo, description: a.descricao.slice(0, 150) } : { title: 'Evento não encontrado' };
}

export default async function PaginaAnuncio({ params }: Props) {
  const a = await obterAnuncio((await params).id);
  if (!a) notFound();
  return (
    <section className="contentor pub-anuncio">
      <div className="pub-anuncio__cartaz">
        <CartazEvento evento={a} grande prioridade tamanhos="(max-width: 860px) 90vw, 420px" />
      </div>
      <div className="pub-anuncio__texto">
        <span className="pub-etiqueta pub-etiqueta--linha">Publicidade</span>
        <h1>{a.titulo}</h1>
        <dl className="pub-dados">
          <div><dt>Data</dt><dd>{formatarPeriodoExtenso(a.dataInicio, a.dataFim)}</dd></div>
          <div><dt>Horário</dt><dd>{a.horario}</dd></div>
          <div><dt>Local</dt><dd>{a.local}</dd></div>
          <div><dt>Categoria</dt><dd><Link href={`/categorias/${a.categoria}`}>{a.categoriaNome}</Link></dd></div>
          <div><dt>Formato</dt><dd>{a.formato}</dd></div>
          <div><dt>Organizador</dt><dd>{a.organizador}</dd></div>
        </dl>
        <p className="pub-anuncio__descricao">{a.descricao}</p>
        {a.ligacao
          ? <a className="botao botao--verde" href={a.ligacao} target="_blank" rel="noopener noreferrer nofollow sponsored">Ingressos e mais informações</a>
          : <p className="pub-ajuda">O organizador não indicou uma ligação. Contacte-o directamente.</p>}
        <p className="pub-ajuda">Os ingressos deste evento não são vendidos na Billet.</p>
      </div>
    </section>
  );
}
