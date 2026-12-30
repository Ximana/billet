import type { Metadata } from 'next';
import { BotaoAccao } from '@/componentes/administracao/BotaoAccao';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { listarDevolucoes, listarReembolsos } from '@/servidor/servicos/administracao';
import { formatarDataHora, formatarKz } from '@/utilitarios/formatar';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Reembolsos') };
}

export default async function PaginaReembolsos({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  await exigirAdminPagina('/administracao/reembolsos');
  const [pedidos, devolucoes] = await Promise.all([listarReembolsos(), listarDevolucoes()]);
  return (
    <>
      <p className="admin__nota">{t('Pagamentos confirmados depois de a reserva expirar e sem lugares livres. Faça o reembolso junto do fornecedor de pagamentos e depois marque-o aqui: o cliente é avisado por email.')}</p>
      {pedidos.length === 0 ? <p className="vazio">{t('Não há reembolsos.')}</p> : (
        <div className="tabela-rolavel">
          <table className="tabela">
            <thead><tr><th>{t('Data')}</th><th>{t('Cliente')}</th><th>{t('Pedido')}</th><th>{t('Pagamento')}</th><th>{t('Valor')}</th><th>{t('Estado')}</th><th><span className="so-leitores">{t('Acção')}</span></th></tr></thead>
            <tbody>
              {pedidos.map((p) => (
                <tr key={p.id}>
                  <td>{formatarDataHora(p.criadoEm, idioma)}</td>
                  <td>{p.cliente.nome}<br /><small>{p.cliente.email} · {p.cliente.contacto}</small></td>
                  <td>{p.itens.map((i) => <div key={i}>{i}</div>)}</td>
                  <td>{p.pagamento
                    ? <>{p.pagamento.metodo === 'REFERENCIA' ? t('Ref. {referencia}', { referencia: p.pagamento.referencia }) : t('Express {telemovel}', { telemovel: p.pagamento.telemovel })}<br /><small>{p.pagamento.referenciaExterna}</small></>
                    : '—'}</td>
                  <td>{formatarKz(p.total, idioma)}</td>
                  <td><span className={`etiqueta etiqueta--${p.estado === 'REEMBOLSAR' ? 'aviso' : 'ok'}`}>{p.estado === 'REEMBOLSAR' ? t('A reembolsar') : t('Reembolsado')}</span></td>
                  <td>{p.estado === 'REEMBOLSAR' && (
                    <BotaoAccao url={`/api/admin/pedidos/${p.id}/reembolsar`} rotulo={t('Marcar reembolsado')} confirmacao={t('Confirma que o reembolso já foi efectuado ao cliente?')} />
                  )}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <h2 className="admin__subtitulo">{t('Pagamentos a devolver')}</h2>
      <p className="admin__nota">{t('Dinheiro recebido sem contrapartida: pagamentos em duplicado, pagamentos tardios e campanhas recusadas.')}</p>
      {devolucoes.length === 0 ? <p className="vazio">{t('Não há reembolsos.')}</p> : (
        <div className="tabela-rolavel">
          <table className="tabela">
            <thead><tr><th>{t('Data')}</th><th>{t('Cliente')}</th><th>{t('Origem')}</th><th>{t('Pagamento')}</th><th>{t('Valor')}</th><th>{t('Estado')}</th><th><span className="so-leitores">{t('Acção')}</span></th></tr></thead>
            <tbody>
              {devolucoes.map((d) => (
                <tr key={`${d.origem}-${d.id}`}>
                  <td>{formatarDataHora(d.desde, idioma)}</td>
                  <td>{d.cliente.nome}<br /><small>{d.cliente.email} · {d.cliente.contacto}</small></td>
                  <td>{d.origem === 'INGRESSOS' ? t('Ingressos') : d.origem === 'ANULACAO' ? t('Ingressos anulados') : t('Publicidade')}<br /><small>{d.descricao}</small></td>
                  <td>{d.metodo === null ? t('Ver pagamento do pedido') : d.metodo === 'REFERENCIA' ? t('Ref. {referencia}', { referencia: d.referencia }) : t('Express {telemovel}', { telemovel: d.telemovel })}<br /><small>{d.referenciaExterna}</small></td>
                  <td>{formatarKz(d.montante, idioma)}</td>
                  <td><span className={`etiqueta etiqueta--${d.reembolsado ? 'ok' : 'aviso'}`}>{d.reembolsado ? t('Reembolsado') : t('A reembolsar')}</span></td>
                  <td>{!d.reembolsado && <BotaoAccao url={`/api/admin/devolucoes/${d.origem}/${d.id}`} rotulo={t('Marcar reembolsado')} confirmacao={t('Confirma que o reembolso já foi efectuado ao cliente?')} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
