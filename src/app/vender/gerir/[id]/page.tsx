import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PainelGestao } from '@/componentes/eventos/PainelGestao';
import { exigirSessaoPagina } from '@/servidor/autenticacao/sessao';
import { ErroAplicacao } from '@/servidor/erros';
import { obterEventoGerido } from '@/servidor/servicos/eventos';
import type { Evento } from '@/tipos';

export const metadata: Metadata = { title: 'A gerir evento' };

export default async function PaginaGerirEvento({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const utilizador = await exigirSessaoPagina(`/vender/gerir/${id}`);

  let evento: Evento;
  try {
    evento = await obterEventoGerido(id, utilizador.id, utilizador.papel === 'ADMIN');
  } catch (e) {
    if (e instanceof ErroAplicacao) notFound();
    throw e;
  }

  return (
    <section className="contentor contentor--gestao">
      <p className="migalhas"><Link href="/vender/gerir">Os meus eventos</Link> / {evento.titulo}</p>
      <h1 className="titulo-pilula">A GERIR EVENTO</h1>
      <PainelGestao evento={evento} categoria={evento.categoriaNome} />
    </section>
  );
}
