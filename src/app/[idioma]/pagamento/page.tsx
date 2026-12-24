import type { Metadata } from 'next';
import { FluxoPagamento } from '@/componentes/pagamento/FluxoPagamento';
import { exigirVerificadoPagina } from '@/servidor/autenticacao/sessao';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Pagamento') };
}

export default async function PaginaPagamento({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  await exigirVerificadoPagina('/pagamento');
  return (
    <section className="contentor">
      <h1 className="so-leitores">{t('Pagamento')}</h1>
      <FluxoPagamento />
    </section>
  );
}
