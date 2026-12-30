import type { Metadata } from 'next';
import { seo } from '@/utilitarios/seo';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CartazEvento } from '@/componentes/eventos/CartazEvento';
import { obterAnuncio } from '@/servidor/servicos/campanhas';
import { formatarPeriodoExtenso } from '@/utilitarios/formatar';
import { tradutor } from '@/i18n/traduzir';

export const revalidate = 60;

type Props = { params: Promise<{ idioma: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { idioma, id } = await params;
  const a = await obterAnuncio(id);
  return a ? seo(idioma, `/anuncios/${id}`, { titulo: a.titulo, descricao: a.descricao, imagem: a.imagem }) : { title: tradutor(idioma)('Evento não encontrado') };
}

export default async function PaginaAnuncio({ params }: Props) {
  const { idioma } = await params; const t = tradutor(idioma);
  const a = await obterAnuncio((await params).id);
  if (!a) notFound();
  return (
    <section className="contentor pub-anuncio">
      <div className="pub-anuncio__cartaz">
        <CartazEvento evento={a} grande prioridade tamanhos="(max-width: 860px) 90vw, 420px" />
      </div>
      <div className="pub-anuncio__texto">
        <span className="pub-etiqueta pub-etiqueta--linha">{t('Publicidade')}</span>
        <h1>{a.titulo}</h1>
        <dl className="pub-dados">
          <div><dt>{t('Data')}</dt><dd>{formatarPeriodoExtenso(a.dataInicio, a.dataFim, idioma)}</dd></div>
          <div><dt>{t('Horário')}</dt><dd>{t(a.horario)}</dd></div>
          <div><dt>{t('Local')}</dt><dd>{t(a.local)}</dd></div>
          <div><dt>{t('Categoria')}</dt><dd><Link href={`/categorias/${a.categoria}`}>{t(a.categoriaNome)}</Link></dd></div>
          <div><dt>{t('Formato')}</dt><dd>{t(a.formato)}</dd></div>
          <div><dt>{t('Organizador')}</dt><dd>{a.organizador}</dd></div>
        </dl>
        <p className="pub-anuncio__descricao">{a.descricao}</p>
        {a.ligacao
          ? <a className="botao botao--verde" href={a.ligacao} target="_blank" rel="noopener noreferrer nofollow sponsored">{t('Ingressos e mais informações')}</a>
          : <p className="pub-ajuda">{t('O organizador não indicou uma ligação. Contacte-o directamente.')}</p>}
        <p className="pub-ajuda">{t('Os ingressos deste evento não são vendidos na Billet.')}</p>
      </div>
    </section>
  );
}
