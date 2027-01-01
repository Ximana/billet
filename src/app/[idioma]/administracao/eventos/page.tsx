import type { Metadata } from 'next';
import Link from 'next/link';
import { BotaoAccao } from '@/componentes/administracao/BotaoAccao';
import { BotaoRecusar } from '@/componentes/administracao/BotaoRecusar';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { listarEventosAdmin } from '@/servidor/servicos/administracao';
import { formatarDataHora, formatarKz, formatarPeriodoExtenso } from '@/utilitarios/formatar';
import { Paginacao } from '@/componentes/ui/Paginacao';
import { lerPagina } from '@/utilitarios/paginacao';
import { paginasEventos } from '@/servidor/servicos/administracao';
import { BotaoModal } from '@/componentes/ui/BotaoModal';
import { listarAlteracoesPendentes } from '@/servidor/servicos/edicao';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Eventos') };
}

const ESTADOS = ['PENDENTE', 'PUBLICADO', 'RECUSADO', 'ARQUIVADO', 'CANCELADO'] as const;
const ROTULOS = { PENDENTE: 'Pendentes', PUBLICADO: 'Publicados', RECUSADO: 'Recusados', ARQUIVADO: 'Arquivados', CANCELADO: 'Cancelados' } as const;

export default async function PaginaEventosAdmin({ params, searchParams }: { searchParams: Promise<{ estado?: string; pagina?: string }> } & { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const tr = tradutor(idioma);
  await exigirAdminPagina('/administracao/eventos');
  const { estado: bruto } = await searchParams;
  const estado = ESTADOS.find((e) => e === bruto) ?? 'PENDENTE';
  const pagina = lerPagina((await searchParams).pagina);
  const eventos = await listarEventosAdmin(estado, pagina);

  const alteracoes = await listarAlteracoesPendentes();

  return (
    <>
      <div className="admin__filtros">
        {ESTADOS.map((e) => (
          <Link key={e} href={`/administracao/eventos?estado=${e}`} className={e === estado ? 'activa' : undefined}>{tr(ROTULOS[e])}</Link>
        ))}
      </div>

      {alteracoes.length > 0 && (
        <>
          <h2 className="admin__subtitulo">{tr('Alterações por aprovar')}</h2>
          <ul className="admin__lista">
            {alteracoes.map((a) => (
              <li key={a.slug} className="admin__item">
                <h2>{a.titulo}</h2>
                <p>{a.dono}</p>
                <p><strong>{tr('Antes')}:</strong> {a.antes.join(' | ')}</p>
                <p><strong>{tr('Depois')}:</strong> {a.depois.join(' | ')}</p>
                {a.organizador && <p><strong>{tr('Organizador')}:</strong> {a.organizador.antes} → {a.organizador.depois}</p>}
                {a.descricao && (
                  <details open>
                    <summary>{tr('Descrição nova')}</summary>
                    <p className="gaveta__texto">{a.descricao.depois}</p>
                  </details>
                )}
                {a.ligacao !== null && <p><strong>{tr('Link de acesso')}:</strong> {a.ligacao || '—'}</p>}
                {a.ficheiros.length > 0 && (
                  <p><strong>{tr('Ficheiros novos')}:</strong> {a.ficheiros.map((u, k) => <a key={u} href={u} target="_blank" rel="noopener noreferrer"> [{k + 1}] </a>)}</p>
                )}
                <div className="admin__accoes">
                  <BotaoAccao url={`/api/admin/eventos/${a.slug}/alteracao`} corpo={{ aprovar: true }} rotulo={tr('Aprovar')} />
                  <BotaoModal url={`/api/admin/eventos/${a.slug}/alteracao`} extra={{ aprovar: false }} rotulo={tr('Recusar')} titulo={tr('Recusar')} classe="botao--vermelho" campos={[{ nome: 'motivo', rotulo: tr('Motivo'), tipo: 'textarea' }]} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {eventos.length === 0 ? <p className="vazio">{tr('Nenhum evento neste estado.')}</p> : (
        <ul className="admin__lista">
          {eventos.map(({ evento: e, destaque, dono, iban, criadoEm }) => (
            <li key={e.id} className="admin__item">
              <div className="admin__item-cabecalho">
                <div>
                  <h2>{e.titulo}</h2>
                  <p>{tr(e.local)} · {formatarPeriodoExtenso(e.dataInicio, e.dataFim, idioma)} · {tr(e.horario)} · {e.sessoes.length > 1 ? tr('{length} sessões', { length: e.sessoes.length }) : tr(e.formato)}</p>
                  {e.sessoes.length > 1 && <p>{e.sessoes.map((s, i) => tr('Sessão {n}: {categoria} · {formato}', { n: i + 1, categoria: tr(s.categoriaNome), formato: tr(s.formato) })).join(' | ')}</p>}
                  <p>{tr('Organizador: {nome} ({nome2}, {email}) · submetido em {valor}', { nome: e.organizador.nome, nome2: dono.nome, email: dono.email, valor: formatarDataHora(criadoEm, idioma) })}</p>
                  {e.motivoRecusa && <p className="admin__motivo">{tr('Motivo da recusa: {motivoRecusa}', { motivoRecusa: e.motivoRecusa })}</p>}
                </div>
                <div className="admin__accoes">
                  {estado === 'PUBLICADO' && <Link href={`/evento/${e.id}`} className="botao botao--pequeno botao--contorno">{tr('Ver página')}</Link>}
                  {(estado === 'PENDENTE' || estado === 'RECUSADO') && (
                    <BotaoAccao url={`/api/admin/eventos/${e.id}/decisao`} corpo={{ decisao: 'PUBLICADO' }} rotulo={estado === 'RECUSADO' ? tr('Aprovar agora') : tr('Aprovar')} />
                  )}
                  {estado === 'PENDENTE' && <BotaoRecusar slug={e.id} titulo={e.titulo} />}
                  {estado === 'PUBLICADO' && (
                    <BotaoAccao url={`/api/admin/eventos/${e.id}/decisao`} corpo={{ decisao: 'ARQUIVADO' }} rotulo={tr('Arquivar')} classe="botao--vermelho"
                      confirmacao={tr('Arquivar o evento? Deixa de estar visível e à venda. Só é possível sem ingressos por usar.')} />
                  )}
                  {estado === 'PUBLICADO' && <BotaoAccao url={`/api/admin/eventos/${e.id}/destaque`} corpo={{ destaque: !destaque }} rotulo={destaque ? tr('Tirar destaque') : tr('Destacar')} classe="botao--amarelo" />}
                  {estado !== 'CANCELADO' && !e.terminado && (
                    <BotaoModal url={`/api/gestao/eventos/${e.id}/cancelar`} rotulo={tr('Cancelar evento')} titulo={tr('Cancelar evento')} classe="botao--vermelho"
                      texto={tr('Não pode ser desfeito. Os ingressos são anulados, os compradores são avisados e os valores pagos ficam a reembolsar.')}
                      campos={[{ nome: 'motivo', rotulo: tr('Motivo'), tipo: 'textarea' }]} />
                  )}
                  {estado === 'ARQUIVADO' && <BotaoAccao url={`/api/admin/eventos/${e.id}/decisao`} corpo={{ decisao: 'PUBLICADO' }} rotulo={tr('Republicar')} />}
                </div>
              </div>
              <details>
                <summary>{tr('Detalhes')}</summary>
                <p>{e.descricao}</p>
                <p>{tr('Contacto: {contacto} · {email} · IBAN: {iban}', { contacto: e.organizador.contacto, email: e.organizador.email, iban })}</p>
                <table className="tabela">
                  <thead><tr><th>{tr('Ingresso')}</th><th>{tr('Preço')}</th><th>{tr('Lugares')}</th><th>{tr('Vendidos')}</th></tr></thead>
                  <tbody>{e.ingressos.map((t) => <tr key={t.id}><td>{t.nome}</td><td>{formatarKz(t.preco, idioma)}</td><td>{t.lugares}</td><td>{t.vendidos}</td></tr>)}</tbody>
                </table>
              </details>
            </li>
          ))}
        </ul>
      )}
      <Paginacao pagina={pagina} paginas={await paginasEventos(estado)} caminho="/administracao/eventos" params={{ estado }} />
    </>
  );
}
