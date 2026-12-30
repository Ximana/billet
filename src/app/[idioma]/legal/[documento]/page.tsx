import type { Metadata } from 'next';
import { seo } from '@/utilitarios/seo';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { EMPRESA, TERMOS_REVISTOS, VERSAO_TERMOS } from '@/config/empresa';
import { DOCUMENTOS, documentoLegal, eDocumento } from '@/conteudo';
import { tradutor } from '@/i18n/traduzir';

type Props = { params: Promise<{ idioma: string; documento: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => DOCUMENTOS.map((documento) => ({ documento }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { idioma, documento } = await params;
  return eDocumento(documento) ? seo(idioma, `/legal/${documento}`, { titulo: documentoLegal(idioma, documento).titulo }) : {};
}

export default async function PaginaLegal({ params }: Props) {
  const { idioma, documento } = await params;
  if (!eDocumento(documento)) notFound();
  const t = tradutor(idioma);
  const d = documentoLegal(idioma, documento);
  return (
    <article className="contentor legal">
      <nav className="legal__indice" aria-label={t('Documentos legais')}>
        {DOCUMENTOS.map((x) => (
          <Link key={x} href={`/legal/${x}`} aria-current={x === documento ? 'page' : undefined}>{documentoLegal(idioma, x).titulo}</Link>
        ))}
      </nav>
      <h1>{d.titulo}</h1>
      <p className="legal__versao">{t('Versão de {data}', { data: VERSAO_TERMOS.split('-').reverse().join('/') })}</p>
      {!TERMOS_REVISTOS && <p className="aviso">{t('Versão provisória, em revisão jurídica.')}</p>}
      {d.seccoes.map((s) => (
        <section key={s.titulo}>
          <h2>{s.titulo}</h2>
          {s.paragrafos.map((p) => <p key={p}>{p}</p>)}
        </section>
      ))}
      <p>
        {[EMPRESA.nomeLegal, EMPRESA.nif && `NIF ${EMPRESA.nif}`, t(EMPRESA.morada)].filter(Boolean).join(' · ')}
        <br /><Link href="/contacto">{t('Contacte-nos')}</Link> · <a href={`mailto:${EMPRESA.email}`}>{EMPRESA.email}</a>
      </p>
    </article>
  );
}
