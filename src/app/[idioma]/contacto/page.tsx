import type { Metadata } from 'next';
import { seo } from '@/utilitarios/seo';
import Link from 'next/link';
import { EMPRESA } from '@/config/empresa';
import { FormularioContacto } from '@/componentes/legal/FormularioContacto';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const { idioma } = await params; const t = tradutor(idioma);
  return seo(idioma, '/contacto', { titulo: t('Contacto') });
}

export default async function PaginaContacto({ params }: { params: Promise<{ idioma: string }> }) {
  const t = tradutor((await params).idioma);
  return (
    <section className="contentor legal">
      <h1 className="titulo-pilula">{t('CONTACTO')}</h1>
      <p>{t('Antes de escrever, veja se a resposta está nas')}{' '}<Link href="/perguntas-frequentes">{t('Perguntas frequentes')}</Link>.</p>
      <p>
        <a href={`mailto:${EMPRESA.email}`}>{EMPRESA.email}</a>
        {EMPRESA.telefone && <> · <a href={`tel:${EMPRESA.telefone.replace(/\s/g, '')}`}>{EMPRESA.telefone}</a></>}
        <br />{t(EMPRESA.morada)}
      </p>
      <FormularioContacto />
    </section>
  );
}
