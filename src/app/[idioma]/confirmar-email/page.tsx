import type { Metadata } from 'next';
import { BotaoModal } from '@/componentes/ui/BotaoModal';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Confirmar email'), robots: { index: false } };
}

/** Pede um clique: os filtros de email abrem ligações sozinhos. */
export default async function PaginaConfirmarEmail({ params, searchParams }: { params: Promise<{ idioma: string }>; searchParams: Promise<{ token?: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const { token = '' } = await searchParams;
  return (
    <section className="contentor pagina-centrada">
      <h1>{t('Confirme o seu novo email')}</h1>
      <BotaoModal url="/api/conta/confirmar-email" extra={{ token }} rotulo={t('Confirmar email')} titulo={t('Confirmar email')} destino="/conta" />
    </section>
  );
}
