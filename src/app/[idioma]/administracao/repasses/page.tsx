import type { Metadata } from 'next';
import { BotaoAccao } from '@/componentes/administracao/BotaoAccao';
import { FormularioRepasse } from '@/componentes/administracao/FormularioRepasse';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { listarContasEventos } from '@/servidor/servicos/repasses';
import { formatarDataHora, formatarKz } from '@/utilitarios/formatar';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Repasses') };
}

export default async function PaginaRepasses({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  await exigirAdminPagina('/administracao/repasses');
  const contas = await listarContasEventos();
  const porPagar = contas.filter((c) => c.porPagar.bruto > 0);
  const pagos = contas.flatMap((c) => c.pagos.map((r) => ({ ...r, titulo: c.titulo, organizador: c.organizador.nome })))
    .sort((a, b) => b.pagoEm.localeCompare(a.pagoEm));
  return (
    <>
      <p className="admin__nota">{t('A transferência é feita no seu banco; aqui fica o registo. Só depois de o evento terminar e de confirmar a identidade do organizador (documento e titular do IBAN).')}</p>
      {porPagar.length === 0 ? <p className="vazio">{t('Não há valores por repassar.')}</p> : (
        <div className="tabela-rolavel">
          <table className="tabela">
            <thead><tr><th>{t('Evento')}</th><th>{t('Organizador')}</th><th>IBAN</th><th>{t('Vendas')}</th><th>{t('Comissão')}</th><th>{t('A transferir')}</th><th><span className="so-leitores">{t('Acção')}</span></th></tr></thead>
            <tbody>
              {porPagar.map((c) => (
                <tr key={c.eventoId}>
                  <td>{c.titulo}</td>
                  <td>{c.organizador.nome}<br /><small>{c.organizador.email}</small></td>
                  <td><small>{c.iban}</small></td>
                  <td>{formatarKz(c.porPagar.bruto, idioma)}</td>
                  <td>{formatarKz(c.porPagar.comissao, idioma)}</td>
                  <td><strong>{formatarKz(c.porPagar.liquido, idioma)}</strong>{c.divida > 0 && <><br /><small>{t('Reembolsos a recuperar: {valor}', { valor: formatarKz(c.divida, idioma) })}</small></>}</td>
                  <td>
                    {!c.terminado ? <span className="etiqueta">{t('A aguardar o fim do evento')}</span>
                      : !c.organizador.verificado ? <BotaoAccao url={`/api/admin/utilizadores/${c.organizador.id}/identidade`} rotulo={t('Confirmar identidade')} confirmacao={t('Confirma que verificou o documento do organizador e o titular do IBAN?')} />
                        : <FormularioRepasse eventoId={c.eventoId} valor={c.porPagar.liquido} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pagos.length > 0 && (
        <>
          <h2 className="admin__subtitulo">{t('Transferências feitas')}</h2>
          <div className="tabela-rolavel">
            <table className="tabela">
              <thead><tr><th>{t('Data')}</th><th>{t('Evento')}</th><th>{t('Organizador')}</th><th>{t('Valor')}</th><th>{t('Comprovativo')}</th></tr></thead>
              <tbody>
                {pagos.map((r) => (
                  <tr key={r.id}><td>{formatarDataHora(r.pagoEm, idioma)}</td><td>{r.titulo}</td><td>{r.organizador}</td><td>{formatarKz(r.liquido, idioma)}</td><td>{r.comprovativo}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
