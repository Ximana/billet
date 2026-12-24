import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { VendaPorta } from '@/componentes/entrada/VendaPorta';
import { exigirVerificadoPagina } from '@/servidor/autenticacao/sessao';
import { ErroAplicacao } from '@/servidor/erros';
import { obterEventoGerido } from '@/servidor/servicos/eventos';
import type { Evento } from '@/tipos';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Comprar na porta') };
}
export const dynamic = 'force-dynamic';

export default async function PaginaPorta({ params }: { params: Promise<{ idioma: string; id: string }> }) {
  const { idioma } = await params; const tr = tradutor(idioma);
  const { id } = await params;
  const utilizador = await exigirVerificadoPagina(`/vender/gerir/${id}/porta`);
  let evento: Evento;
  try {
    evento = await obterEventoGerido(id, utilizador.id, utilizador.papel === 'ADMIN');
  } catch (e) {
    if (e instanceof ErroAplicacao) notFound();
    throw e;
  }
  return (
    <section className="contentor contentor--gestao">
      <p className="migalhas"><Link href="/vender/gerir">{tr('Os meus eventos')}</Link> / <Link href={`/vender/gerir/${id}`}>{evento.titulo}</Link> / {tr('Comprar na porta')}</p>
      <h1 className="titulo-pilula">{tr('COMPRAR NA PORTA')}</h1>
      {evento.estado !== 'PUBLICADO'
        ? <p className="aviso">{tr('Só pode vender à porta depois de o evento ser publicado.')}</p>
        : <VendaPorta eventoId={id} titulo={evento.titulo} tipos={evento.ingressos.map((t) => ({ id: t.id, nome: t.nome, preco: t.preco, disponiveis: t.disponiveis }))} />}
    </section>
  );
}
