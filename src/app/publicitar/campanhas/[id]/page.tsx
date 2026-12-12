import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdicionarInfluenciadores } from '@/componentes/publicidade/AdicionarInfluenciadores';
import { NegociacaoProposta } from '@/componentes/publicidade/NegociacaoProposta';
import { exigirVerificadoPagina } from '@/servidor/autenticacao/sessao';
import { ErroAplicacao } from '@/servidor/erros';
import { obterMinhaCampanha } from '@/servidor/servicos/campanhas';
import { listarInfluenciadores } from '@/servidor/servicos/influenciadores';
import { formatarDataHora, formatarKz, formatarPeriodoExtenso } from '@/utilitarios/formatar';
import { MAX_INFLUENCIADORES_POR_CAMPANHA, ROTULO_CAMPANHA, obterPacote } from '@/utilitarios/publicidade';

export const metadata: Metadata = { title: 'Campanha' };
export const dynamic = 'force-dynamic';

export default async function PaginaCampanha({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await exigirVerificadoPagina(`/publicitar/campanhas/${id}`);
  const c = await obterMinhaCampanha(id, u.id).catch((e) => { if (e instanceof ErroAplicacao && e.estado === 404) notFound(); throw e; });
  const pacote = obterPacote(c.pacote);
  const emCurso = c.propostas.filter((p) => !['RECUSADA', 'CANCELADA'].includes(p.estado));
  const jaConvidados = new Set(c.propostas.map((p) => p.influenciador.id));
  const disponiveis = c.estado === 'RECUSADA' || emCurso.length >= MAX_INFLUENCIADORES_POR_CAMPANHA
    ? [] : (await listarInfluenciadores()).filter((i) => !jaConvidados.has(i.id));

  return (
    <section className="contentor pub">
      <h1 className="titulo-pilula">{c.titulo.toUpperCase()}</h1>
      <p className="migalhas"><Link href="/publicitar/campanhas">← As minhas campanhas</Link></p>

      <div className={`pub-aviso pub-aviso--${c.estado.toLowerCase()}`}>
        <strong>{ROTULO_CAMPANHA[c.estado]}</strong>
        {c.estado === 'AGUARDA_PAGAMENTO' && <><span>Pague o pacote para a campanha seguir para análise.</span><Link className="botao botao--verde botao--pequeno" href={`/publicitar/pagamento?campanha=${c.id}`}>Pagar {formatarKz(c.preco)}</Link></>}
        {c.estado === 'EM_ANALISE' && <span>Recebemos o pagamento. A nossa equipa está a rever o anúncio.</span>}
        {c.estado === 'ACTIVA' && <><span>No ar até {c.activaAte ? formatarDataHora(c.activaAte) : '—'}.</span><Link className="botao botao--contorno botao--pequeno" href={`/anuncios/${c.id}`}>Ver anúncio</Link></>}
        {c.estado === 'RECUSADA' && <span>Motivo: {c.motivoRecusa ?? 'não indicado'}. O valor pago será devolvido pela nossa equipa.</span>}
      </div>

      <dl className="pub-dados">
        <div><dt>Pacote</dt><dd>{pacote.nome} · {formatarKz(c.preco)}</dd></div>
        <div><dt>Datas</dt><dd>{formatarPeriodoExtenso(c.dataInicio, c.dataFim)} · {c.horario}</dd></div>
        <div><dt>Local</dt><dd>{c.local} ({c.formato})</dd></div>
        <div><dt>Categoria</dt><dd>{c.categoriaNome}</dd></div>
        {pacote.publicacoesRedes > 0 && <div><dt>Redes sociais</dt><dd>{c.redesPublicadas} de {c.redesIncluidas} publicações feitas</dd></div>}
        {c.ligacao && <div><dt>Ligação</dt><dd>{c.ligacao}</dd></div>}
      </dl>

      <h2 className="pub-titulo">Influenciadores</h2>
      {c.propostas.length === 0 ? <p className="vazio">Ainda não convidou influenciadores.</p> : (
        <div className="pub-propostas">{c.propostas.map((p) => <NegociacaoProposta key={p.id} proposta={p} />)}</div>
      )}
      {c.estado === 'AGUARDA_PAGAMENTO' && c.propostas.length > 0 && <p className="pub-ajuda">Os influenciadores só recebem as propostas depois de pagar o pacote.</p>}
      {disponiveis.length > 0 && <AdicionarInfluenciadores campanhaId={c.id} disponiveis={disponiveis} ja={emCurso.length} />}
    </section>
  );
}
