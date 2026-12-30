import type { Metadata } from 'next';
import { seo } from '@/utilitarios/seo';
import Link from 'next/link';
import { perguntas } from '@/conteudo';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const { idioma } = await params; const t = tradutor(idioma);
  return seo(idioma, '/perguntas-frequentes', { titulo: t('Perguntas frequentes') });
}

export default async function PaginaPerguntas({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  return (
    <section className="contentor legal">
      <h1 className="titulo-pilula">{t('PERGUNTAS FREQUENTES')}</h1>
      {perguntas(idioma).map((p) => (
        <details key={p.pergunta}>
          <summary>{p.pergunta}</summary>
          <p>{p.resposta}</p>
        </details>
      ))}
      <p>{t('Não encontrou a resposta?')}{' '}<Link href="/contacto">{t('Contacte-nos')}</Link>.</p>
    </section>
  );
}
