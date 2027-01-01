import type { Metadata } from 'next';
import Link from 'next/link';
import { BotaoAccao } from '@/componentes/administracao/BotaoAccao';
import { BotaoModal } from '@/componentes/ui/BotaoModal';
import { BotaoDecidirComMotivo } from '@/componentes/administracao/BotaoDecidirComMotivo';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { listarCampanhasAdmin, listarRepasses } from '@/servidor/servicos/campanhas';
import { formatarDataHora, formatarKz, formatarPeriodoExtenso } from '@/utilitarios/formatar';
import { ROTULO_CAMPANHA, obterPacote } from '@/utilitarios/publicidade';
import { Paginacao } from '@/componentes/ui/Paginacao';
import { lerPagina } from '@/utilitarios/paginacao';
import { paginasCampanhas } from '@/servidor/servicos/campanhas';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Publicidade') };
}
export const dynamic = 'force-dynamic';

const ABAS = ['EM_ANALISE', 'ACTIVA', 'RECUSADA', 'REPASSES'] as const;
const ROTULOS = { EM_ANALISE: 'Em análise', ACTIVA: 'Activas', RECUSADA: 'Recusadas', REPASSES: 'Repasses' } as const;

export default async function PaginaPublicidadeAdmin({ params, searchParams }: { searchParams: Promise<{ estado?: string; pagina?: string }> } & { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  await exigirAdminPagina('/administracao/publicidade');
  const { estado: bruto } = await searchParams;
  const aba = ABAS.find((a) => a === bruto) ?? 'EM_ANALISE';
  const pagina = lerPagina((await searchParams).pagina);
  const [campanhas, repasses] = await Promise.all([aba === 'REPASSES' ? [] : listarCampanhasAdmin(aba, pagina), aba === 'REPASSES' ? listarRepasses() : []]);

  return (
    <>
      <div className="admin__filtros">
        {ABAS.map((a) => <Link key={a} href={`/administracao/publicidade?estado=${a}`} className={a === aba ? 'activa' : undefined}>{t(ROTULOS[a])}</Link>)}
      </div>

      {aba === 'REPASSES' ? (
        repasses.length === 0 ? <p className="vazio">{t('Ainda não há cachês pagos.')}</p> : (
          <div className="tabela-rolavel"><table className="tabela">
            <thead><tr><th>{t('Campanha')}</th><th>{t('Influenciador')}</th><th>{t('Cachê pago')}</th><th>{t('Comissão Billet')}</th><th>{t('A repassar')}</th><th><span className="so-leitores">{t('Acção')}</span></th></tr></thead>
            <tbody>
              {repasses.map((r) => (
                <tr key={r.propostaId}>
                  <td>{r.campanha}</td>
                  <td>{r.influenciador}{r.contacto && <><br /><small>{r.contacto}</small></>}</td>
                  <td>{formatarKz(r.cache, idioma)}</td><td>{formatarKz(r.comissao, idioma)}</td><td><strong>{formatarKz(r.aRepassar, idioma)}</strong></td>
                  <td>
                    {r.publicacaoUrl ? <p><a href={r.publicacaoUrl} target="_blank" rel="noopener noreferrer nofollow">{t('Ver publicação')}</a></p> : <p><small>{t('Sem publicação indicada')}</small></p>}
                    {r.repassadoEm ? t('Repassado em {valor}', { valor: formatarDataHora(r.repassadoEm, idioma) }) : (
                      <>
                        {r.publicacaoUrl && <BotaoAccao url={`/api/admin/propostas/${r.propostaId}/repasse`} rotulo={t('Marcar repassado')} confirmacao={t('Confirma que {valor} foram enviados a {influenciador}?', { valor: formatarKz(r.aRepassar, idioma), influenciador: r.influenciador })} />}
                        <BotaoModal url={`/api/admin/propostas/${r.propostaId}/cancelar`} rotulo={t('Cancelar e reembolsar')} titulo={t('Cancelar e reembolsar')} classe="botao--vermelho" campos={[{ nome: 'motivo', rotulo: t('Motivo'), tipo: 'textarea' }]} />
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )
      ) : campanhas.length === 0 ? <p className="vazio">{t('Nenhuma campanha neste estado.')}</p> : (
        <ul className="admin__lista">
          {campanhas.map((c) => {
            const pacote = obterPacote(c.pacote);
            return (
              <li key={c.id} className="admin__item">
                <div className="admin__item-cabecalho">
                  <div>
                    <h2>{c.titulo}</h2>
                    <p>{c.local} · {formatarPeriodoExtenso(c.dataInicio, c.dataFim, idioma)} · {t(c.horario)} · {t(c.formato)} · {t(c.categoriaNome)}</p>
                    <p>{t('Pacote {nome} ({valor}) · {n}', { nome: t(pacote.nome), valor: formatarKz(c.preco, idioma), n: t(ROTULO_CAMPANHA[c.estado]) })}{c.activaAte && t(' até {valor}', { valor: formatarDataHora(c.activaAte, idioma) })}</p>
                    <p>{t('Organizador: {organizador} · {contacto} · {emailOrganizador} (conta: {nome}, {email})', { organizador: c.organizador, contacto: c.contacto, emailOrganizador: c.emailOrganizador, nome: c.dono.nome, email: c.dono.email })}</p>
                    {c.ligacao && <p>{t('Ligação:')}{' '}<a href={c.ligacao} target="_blank" rel="noopener noreferrer nofollow">{c.ligacao}</a></p>}
                    {pacote.publicacoesRedes > 0 && <p>{t('Redes sociais: {redesPublicadas} de {redesIncluidas} publicações', { redesPublicadas: c.redesPublicadas, redesIncluidas: c.redesIncluidas })}</p>}
                    {c.motivoRecusa && <p className="admin__motivo">{t('Motivo da recusa: {motivoRecusa}', { motivoRecusa: c.motivoRecusa })}</p>}
                  </div>
                  <div className="admin__accoes">
                    {c.estado === 'EM_ANALISE' && <BotaoAccao url={`/api/admin/campanhas/${c.id}/decisao`} corpo={{ decisao: 'ACTIVA' }} rotulo={t('Aprovar e activar')} />}
                    {c.estado === 'EM_ANALISE' && <BotaoDecidirComMotivo url={`/api/admin/campanhas/${c.id}/decisao`} decisao="RECUSADA" rotulo={t('Recusar')} titulo={t('Recusar «{titulo}»', { titulo: c.titulo })} aviso={t('O motivo será enviado por email ao organizador. Lembre-se de devolver o valor pago.')} />}
                    {c.estado === 'ACTIVA' && <BotaoDecidirComMotivo url={`/api/admin/campanhas/${c.id}/decisao`} decisao="RECUSADA" rotulo={t('Retirar anúncio')} titulo={t('Retirar «{titulo}»', { titulo: c.titulo })} aviso={t('O motivo será enviado por email ao organizador. Lembre-se de devolver o valor pago.')} />}
                    {c.estado === 'ACTIVA' && <Link href={`/anuncios/${c.id}`} className="botao botao--pequeno botao--contorno">{t('Ver anúncio')}</Link>}
                    {c.estado === 'ACTIVA' && c.redesPublicadas < c.redesIncluidas && <BotaoAccao url={`/api/admin/campanhas/${c.id}/redes`} rotulo={t('+1 publicação nas redes')} classe="botao--amarelo" />}
                  </div>
                </div>
                <details>
                  <summary>{t('Descrição e influenciadores ({length})', { length: c.propostas.length })}</summary>
                  <p>{c.descricao}</p>
                  {c.propostas.length > 0 && (
                    <table className="tabela">
                      <thead><tr><th>{t('Influenciador')}</th><th>{t('Estado')}</th><th>{t('Valor')}</th></tr></thead>
                      <tbody>{c.propostas.map((p) => <tr key={p.id}><td>{p.influenciador.nomeArtistico}</td><td>{p.estado}</td><td>{formatarKz(p.cache, idioma)}</td></tr>)}</tbody>
                    </table>
                  )}
                </details>
              </li>
            );
          })}
        </ul>
      )}
      <Paginacao pagina={pagina} paginas={await (aba === 'REPASSES' ? 1 : paginasCampanhas(aba))} caminho="/administracao/publicidade" params={{ estado: aba }} />
    </>
  );
}
