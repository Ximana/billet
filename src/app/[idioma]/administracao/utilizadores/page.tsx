import type { Metadata } from 'next';
import { BotaoAccao } from '@/componentes/administracao/BotaoAccao';
import { BotaoModal } from '@/componentes/ui/BotaoModal';
import { SeletorPapel } from '@/componentes/administracao/SeletorPapel';
import { BarraPesquisa } from '@/componentes/ui/BarraPesquisa';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { listarUtilizadores } from '@/servidor/servicos/administracao';
import { formatarDataHora } from '@/utilitarios/formatar';
import { Paginacao } from '@/componentes/ui/Paginacao';
import { lerPagina } from '@/utilitarios/paginacao';
import { paginasUtilizadores } from '@/servidor/servicos/administracao';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Utilizadores') };
}

export default async function PaginaUtilizadores({ params, searchParams }: { searchParams: Promise<{ q?: string; pagina?: string }> } & { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const eu = await exigirAdminPagina('/administracao/utilizadores');
  const { q = '' } = await searchParams;
  const pagina = lerPagina((await searchParams).pagina);
  const utilizadores = await listarUtilizadores(q, pagina);
  return (
    <>
      <div className="barra-titulo"><BarraPesquisa accao="/administracao/utilizadores" placeholder={t('Pesquisar por nome ou email...')} valorInicial={q} /></div>
      {utilizadores.length === 0 ? <p className="vazio">{t('Nenhum utilizador encontrado.')}</p> : (
        <div className="tabela-rolavel">
          <table className="tabela">
            <thead><tr><th>{t('Nome')}</th><th>{t('Contacto')}</th><th>{t('Registado em')}</th><th>{t('Eventos')}</th><th>{t('Ingressos')}</th><th>{t('Papel')}</th><th>{t('Conta')}</th></tr></thead>
            <tbody>
              {utilizadores.map((u) => (
                <tr key={u.id}>
                  <td>{u.nome}<br /><small>{u.email}</small> <span className={`etiqueta etiqueta--${u.emailVerificado ? 'ok' : 'aviso'}`}>{u.emailVerificado ? 'confirmado' : t('por confirmar')}</span></td><td>{u.contacto}</td><td>{formatarDataHora(u.criadoEm, idioma)}</td>
                  <td>{u.eventos}</td><td>{u.ingressos}</td>
                  <td><SeletorPapel id={u.id} papel={u.papel} eu={u.id === eu.id} /></td>
                  <td>
                    {u.suspenso && <span className="etiqueta etiqueta--aviso">{t('Suspensa')}</span>}
                    {u.papel !== 'ADMIN' && u.id !== eu.id && (u.suspenso
                      ? <BotaoAccao url={`/api/admin/utilizadores/${u.id}/suspensao`} corpo={{ suspender: false }} rotulo={t('Reactivar')} />
                      : <BotaoModal url={`/api/admin/utilizadores/${u.id}/suspensao`} extra={{ suspender: true }} rotulo={t('Suspender')} titulo={t('Suspender conta')} classe="botao--vermelho"
                          texto={t('A pessoa deixa de poder entrar e as vendas dos seus eventos param. Não cancela eventos nem reembolsa.')} campos={[{ nome: 'motivo', rotulo: t('Motivo'), tipo: 'textarea' }]} />)}
                    {u.verificado && <BotaoAccao url={`/api/admin/utilizadores/${u.id}/identidade`} metodo="DELETE" rotulo={t('Retirar verificação')} classe="botao--contorno" confirmacao={t('Retirar a verificação de identidade?')} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Paginacao pagina={pagina} paginas={await paginasUtilizadores(q)} caminho="/administracao/utilizadores" params={{ q }} />
    </>
  );
}
