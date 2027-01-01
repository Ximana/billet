import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { obterBilhetePublico } from '@/servidor/servicos/ingressos';
import { formatarPeriodoExtenso } from '@/utilitarios/formatar';
import { tradutor } from '@/i18n/traduzir';

export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('O seu bilhete'), robots: { index: false, follow: false } };
}

/** Bilhete com código QR, aberto a partir da ligação enviada por email ou WhatsApp. Não exige sessão. */
export default async function PaginaBilhete({ params }: { params: Promise<{ idioma: string; codigo: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const { codigo } = await params;
  const b = await obterBilhetePublico(decodeURIComponent(codigo));
  if (!b) notFound();
  return (
    <section className="contentor bilhete">
      <h1 className="titulo-pilula">{t('O SEU BILHETE')}</h1>
      <div className={`bilhete__cartao${b.usado || b.anulado ? ' bilhete__cartao--usado' : ''}`}>
        <h2>{b.evento}</h2>
        <p>{t(b.local)}</p>
        <p>{formatarPeriodoExtenso(b.dataInicio, b.dataFim, idioma)} · {t(b.horario)}</p>
        <p className="bilhete__tipo">{t('Ingresso {tipo}', { tipo: b.tipo })}</p>
        {/* SVG gerado no servidor a partir do código validado (BLT-XXXXXXXXXX). */}
        <div className="bilhete__qr" role="img" aria-label={t('Código QR {codigo}', { codigo: b.codigo })} dangerouslySetInnerHTML={{ __html: b.qrSvg }} />
        <code className="bilhete__codigo">{b.codigo}</code>
        {b.ligacaoAcesso && <p><a className="botao botao--pequeno botao--verde" href={b.ligacaoAcesso} target="_blank" rel="noopener noreferrer">{t('Assistir online')}</a></p>}
        {b.anulado ? <p className="bilhete__estado bilhete__estado--usado" role="status">{t('Este ingresso foi anulado.')}</p> : b.usado
          ? <p className="bilhete__estado bilhete__estado--usado" role="status">{t('Este ingresso já foi utilizado.')}</p>
          : <p className="bilhete__estado" role="status">{t('Apresente este código QR à entrada. Só pode ser usado uma vez.')}</p>}
      </div>
    </section>
  );
}
