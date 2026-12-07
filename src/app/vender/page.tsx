import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Vender Billet' };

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

export default function PaginaVender() {
  return (
    <section className="contentor vender">
      <Link href="/vender/criar" className="vender__cartao"><IconeCriar /><span>CRIAR EVENTO</span></Link>
      <Link href="/vender/gerir" className="vender__cartao"><IconeGerir /><span>GERIR EVENTO</span></Link>
    </section>
  );
}
