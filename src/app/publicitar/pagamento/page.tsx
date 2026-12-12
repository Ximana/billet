import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { FluxoPagamentoPublicidade } from '@/componentes/publicidade/FluxoPagamentoPublicidade';
import { exigirVerificadoPagina } from '@/servidor/autenticacao/sessao';
import { ErroAplicacao } from '@/servidor/erros';
import { obterMinhaCampanha, obterPropostaDoPublicitador } from '@/servidor/servicos/campanhas';
import { obterPacote } from '@/utilitarios/publicidade';

export const metadata: Metadata = { title: 'Pagamento', robots: { index: false } };
export const dynamic = 'force-dynamic';

const aoNaoEncontrar = (e: unknown): never => { if (e instanceof ErroAplicacao && e.estado === 404) notFound(); throw e; };

export default async function PaginaPagamentoPublicidade({ searchParams }: { searchParams: Promise<{ campanha?: string; proposta?: string }> }) {
  const { campanha, proposta } = await searchParams;
  const u = await exigirVerificadoPagina(`/publicitar/pagamento?${campanha ? `campanha=${campanha}` : `proposta=${proposta}`}`);

  if (campanha) {
    const c = await obterMinhaCampanha(campanha, u.id).catch(aoNaoEncontrar);
    if (c.estado !== 'AGUARDA_PAGAMENTO') redirect(`/publicitar/campanhas/${c.id}`);
    return (
      <section className="contentor pub">
        <h1 className="titulo-pilula">PAGAMENTO</h1>
        <FluxoPagamentoPublicidade alvo="CAMPANHA" id={c.id} montante={c.preco} descricao={`Pacote ${obterPacote(c.pacote).nome} · ${c.titulo}`} destino={`/publicitar/campanhas/${c.id}`} />
      </section>
    );
  }
  if (proposta) {
    const p = await obterPropostaDoPublicitador(proposta, u.id).catch(aoNaoEncontrar);
    if (p.estado !== 'ACEITE') redirect(`/publicitar/campanhas/${p.campanha.id}`);
    return (
      <section className="contentor pub">
        <h1 className="titulo-pilula">PAGAMENTO</h1>
        <FluxoPagamentoPublicidade alvo="PROPOSTA" id={p.id} montante={p.cache} descricao={`Cachê de ${p.influenciador.nomeArtistico} · ${p.campanha.titulo}`} destino={`/publicitar/campanhas/${p.campanha.id}`} />
      </section>
    );
  }
  notFound();
}
