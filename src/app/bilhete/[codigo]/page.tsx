import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { obterBilhetePublico } from '@/servidor/servicos/ingressos';
import { formatarPeriodoExtenso } from '@/utilitarios/formatar';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'O seu bilhete', robots: { index: false, follow: false } };

/** Bilhete com código QR, aberto a partir da ligação enviada por email ou WhatsApp. Não exige sessão. */
export default async function PaginaBilhete({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  const b = await obterBilhetePublico(decodeURIComponent(codigo));
  if (!b) notFound();
  return (
    <section className="contentor bilhete">
      <h1 className="titulo-pilula">O SEU BILHETE</h1>
      <div className={`bilhete__cartao${b.usado ? ' bilhete__cartao--usado' : ''}`}>
        <h2>{b.evento}</h2>
        <p>{b.local}</p>
        <p>{formatarPeriodoExtenso(b.dataInicio, b.dataFim)} · {b.horario}</p>
        <p className="bilhete__tipo">Ingresso {b.tipo}</p>
        {/* SVG gerado no servidor a partir do código validado (BLT-XXXXXXXXXX). */}
        <div className="bilhete__qr" role="img" aria-label={`Código QR ${b.codigo}`} dangerouslySetInnerHTML={{ __html: b.qrSvg }} />
        <code className="bilhete__codigo">{b.codigo}</code>
        {b.usado
          ? <p className="bilhete__estado bilhete__estado--usado" role="status">Este ingresso já foi utilizado.</p>
          : <p className="bilhete__estado" role="status">Apresente este código QR à entrada. Só pode ser usado uma vez.</p>}
      </div>
    </section>
  );
}
