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
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Campanha') };
}
export const dynamic = 'force-dynamic';

export default async function PaginaCampanha({ params }: { params: Promise<{ idioma: string; id: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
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
      <p className="migalhas"><Link href="/publicitar/campanhas">{t('← As minhas campanhas')}</Link></p>

      <div className={`pub-aviso pub-aviso--${c.estado.toLowerCase()}`}>
        <strong>{t(ROTULO_CAMPANHA[c.estado])}</strong>
        {c.estado === 'AGUARDA_PAGAMENTO' && <><span>{t('Pague o pacote para a campanha seguir para análise.')}</span><Link className="botao botao--verde botao--pequeno" href={`/publicitar/pagamento?campanha=${c.id}`}>{t('Pagar {valor}', { valor: formatarKz(c.preco, idioma) })}</Link></>}
        {c.estado === 'EM_ANALISE' && <span>{t('Recebemos o pagamento. A nossa equipa está a rever o anúncio.')}</span>}
        {c.estado === 'ACTIVA' && <><span>{t('No ar até')}{' '}{c.activaAte ? formatarDataHora(c.activaAte, idioma) : '—'}.</span><Link className="botao botao--contorno botao--pequeno" href={`/anuncios/${c.id}`}>{t('Ver anúncio')}</Link></>}
        {c.estado === 'RECUSADA' && <span>{t('Motivo:')}{' '}{c.motivoRecusa ?? t('não indicado')}{t('. O valor pago será devolvido pela nossa equipa.')}</span>}
      </div>

      <dl className="pub-dados">
        <div><dt>{t('Pacote')}</dt><dd>{t(pacote.nome)} · {formatarKz(c.preco, idioma)}</dd></div>
        <div><dt>{t('Datas')}</dt><dd>{formatarPeriodoExtenso(c.dataInicio, c.dataFim, idioma)} · {t(c.horario)}</dd></div>
        <div><dt>{t('Local')}</dt><dd>{t(c.local)} ({t(c.formato)})</dd></div>
        <div><dt>{t('Categoria')}</dt><dd>{t(c.categoriaNome)}</dd></div>
        {pacote.publicacoesRedes > 0 && <div><dt>{t('Redes sociais')}</dt><dd>{t('{redesPublicadas} de {redesIncluidas} publicações feitas', { redesPublicadas: c.redesPublicadas, redesIncluidas: c.redesIncluidas })}</dd></div>}
        {c.ligacao && <div><dt>{t('Ligação')}</dt><dd>{c.ligacao}</dd></div>}
      </dl>

      <h2 className="pub-titulo">{t('Influenciadores')}</h2>
      {c.propostas.length === 0 ? <p className="vazio">{t('Ainda não convidou influenciadores.')}</p> : (
        <div className="pub-propostas">{c.propostas.map((p) => <NegociacaoProposta key={p.id} proposta={p} />)}</div>
      )}
      {c.estado === 'AGUARDA_PAGAMENTO' && c.propostas.length > 0 && <p className="pub-ajuda">{t('Os influenciadores só recebem as propostas depois de pagar o pacote.')}</p>}
      {disponiveis.length > 0 && <AdicionarInfluenciadores campanhaId={c.id} disponiveis={disponiveis} ja={emCurso.length} />}
    </section>
  );
}
