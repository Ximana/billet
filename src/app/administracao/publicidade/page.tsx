import type { Metadata } from 'next';
import Link from 'next/link';
import { BotaoAccao } from '@/componentes/administracao/BotaoAccao';
import { BotaoDecidirComMotivo } from '@/componentes/administracao/BotaoDecidirComMotivo';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { listarCampanhasAdmin, listarRepasses } from '@/servidor/servicos/campanhas';
import { formatarDataHora, formatarKz, formatarPeriodoExtenso } from '@/utilitarios/formatar';
import { ROTULO_CAMPANHA, obterPacote } from '@/utilitarios/publicidade';

export const metadata: Metadata = { title: 'Publicidade' };
export const dynamic = 'force-dynamic';

const ABAS = ['EM_ANALISE', 'ACTIVA', 'RECUSADA', 'REPASSES'] as const;
const ROTULOS = { EM_ANALISE: 'Em análise', ACTIVA: 'Activas', RECUSADA: 'Recusadas', REPASSES: 'Repasses' } as const;

export default async function PaginaPublicidadeAdmin({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  await exigirAdminPagina('/administracao/publicidade');
  const { estado: bruto } = await searchParams;
  const aba = ABAS.find((a) => a === bruto) ?? 'EM_ANALISE';
  const [campanhas, repasses] = await Promise.all([aba === 'REPASSES' ? [] : listarCampanhasAdmin(aba), aba === 'REPASSES' ? listarRepasses() : []]);

  return (
    <>
      <div className="admin__filtros" role="tablist">
        {ABAS.map((a) => <Link key={a} href={`/administracao/publicidade?estado=${a}`} className={a === aba ? 'activa' : undefined}>{ROTULOS[a]}</Link>)}
      </div>

      {aba === 'REPASSES' ? (
        repasses.length === 0 ? <p className="vazio">Ainda não há cachês pagos.</p> : (
          <table className="tabela">
            <thead><tr><th>Campanha</th><th>Influenciador</th><th>Cachê pago</th><th>Comissão Billet</th><th>A repassar</th><th /></tr></thead>
            <tbody>
              {repasses.map((r) => (
                <tr key={r.propostaId}>
                  <td>{r.campanha}</td>
                  <td>{r.influenciador}{r.contacto && <><br /><small>{r.contacto}</small></>}</td>
                  <td>{formatarKz(r.cache)}</td><td>{formatarKz(r.comissao)}</td><td><strong>{formatarKz(r.aRepassar)}</strong></td>
                  <td>{r.repassadoEm ? `Repassado em ${formatarDataHora(r.repassadoEm)}` : <BotaoAccao url={`/api/admin/propostas/${r.propostaId}/repasse`} rotulo="Marcar repassado" confirmacao={`Confirma que ${formatarKz(r.aRepassar)} foram enviados a ${r.influenciador}?`} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      ) : campanhas.length === 0 ? <p className="vazio">Nenhuma campanha neste estado.</p> : (
        <ul className="admin__lista">
          {campanhas.map((c) => {
            const pacote = obterPacote(c.pacote);
            return (
              <li key={c.id} className="admin__item">
                <div className="admin__item-cabecalho">
                  <div>
                    <h2>{c.titulo}</h2>
                    <p>{c.local} · {formatarPeriodoExtenso(c.dataInicio, c.dataFim)} · {c.horario} · {c.formato} · {c.categoriaNome}</p>
                    <p>Pacote {pacote.nome} ({formatarKz(c.preco)}) · {ROTULO_CAMPANHA[c.estado]}{c.activaAte && ` até ${formatarDataHora(c.activaAte)}`}</p>
                    <p>Organizador: {c.organizador} · {c.contacto} · {c.emailOrganizador} (conta: {c.dono.nome}, {c.dono.email})</p>
                    {c.ligacao && <p>Ligação: <a href={c.ligacao} target="_blank" rel="noopener noreferrer nofollow">{c.ligacao}</a></p>}
                    {pacote.publicacoesRedes > 0 && <p>Redes sociais: {c.redesPublicadas} de {c.redesIncluidas} publicações</p>}
                    {c.motivoRecusa && <p className="admin__motivo">Motivo da recusa: {c.motivoRecusa}</p>}
                  </div>
                  <div className="admin__accoes">
                    {c.estado === 'EM_ANALISE' && <BotaoAccao url={`/api/admin/campanhas/${c.id}/decisao`} corpo={{ decisao: 'ACTIVA' }} rotulo="Aprovar e activar" />}
                    {c.estado === 'EM_ANALISE' && <BotaoDecidirComMotivo url={`/api/admin/campanhas/${c.id}/decisao`} decisao="RECUSADA" rotulo="Recusar" titulo={`Recusar «${c.titulo}»`} aviso="O motivo será enviado por email ao organizador. Lembre-se de devolver o valor pago." />}
                    {c.estado === 'ACTIVA' && <Link href={`/anuncios/${c.id}`} className="botao botao--pequeno botao--contorno">Ver anúncio</Link>}
                    {c.estado === 'ACTIVA' && c.redesPublicadas < c.redesIncluidas && <BotaoAccao url={`/api/admin/campanhas/${c.id}/redes`} rotulo="+1 publicação nas redes" classe="botao--amarelo" />}
                  </div>
                </div>
                <details>
                  <summary>Descrição e influenciadores ({c.propostas.length})</summary>
                  <p>{c.descricao}</p>
                  {c.propostas.length > 0 && (
                    <table className="tabela">
                      <thead><tr><th>Influenciador</th><th>Estado</th><th>Valor</th></tr></thead>
                      <tbody>{c.propostas.map((p) => <tr key={p.id}><td>{p.influenciador.nomeArtistico}</td><td>{p.estado}</td><td>{formatarKz(p.cache)}</td></tr>)}</tbody>
                    </table>
                  )}
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
