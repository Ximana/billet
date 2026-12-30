import type { Metadata } from 'next';
import { seo } from '@/utilitarios/seo';
import Link from 'next/link';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const { idioma } = await params; const t = tradutor(idioma);
  return seo(idioma, '/vender', { titulo: t('Vender Billet') });
}

const IconeCriar = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2.5" y="4.2" width="19" height="17.6" rx="4.2" /><path d="M2.5 9.6h19" />
    <path d="M8 2.2v4M16 2.2v4" strokeWidth="1.5" />
    <path d="m12 12.2 1.1 2.3 2.5.35-1.8 1.75.45 2.5L12 17.9l-2.25 1.2.45-2.5-1.8-1.75 2.5-.35Z" fill="currentColor" strokeWidth=".6" />
  </svg>
);
const IconeGerir = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10.9" /><path d="m7 12.6 3.7 3.7 6.6-7.4" strokeWidth="2.4" />
  </svg>
);

export default async function PaginaVender({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  return (
    <section className="contentor vender">
      <h1 className="so-leitores">{t('Vender Billet')}</h1>
      <Link href="/vender/criar" className="vender__cartao"><IconeCriar /><span>{t('CRIAR EVENTO')}</span></Link>
      <Link href="/vender/gerir" className="vender__cartao"><IconeGerir /><span>{t('GERIR EVENTO')}</span></Link>
    </section>
  );
}
