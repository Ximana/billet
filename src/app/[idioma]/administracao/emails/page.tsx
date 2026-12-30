import type { Metadata } from 'next';
import Link from 'next/link';
import { BotaoAccao } from '@/componentes/administracao/BotaoAccao';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { listarEmails } from '@/servidor/servicos/administracao';
import { formatarDataHora } from '@/utilitarios/formatar';
import { Paginacao } from '@/componentes/ui/Paginacao';
import { lerPagina } from '@/utilitarios/paginacao';
import { paginasEmails } from '@/servidor/servicos/administracao';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Emails') };
}

const ESTADOS = ['FALHADO', 'PENDENTE', 'ENVIADO'] as const;
const ROTULOS = { FALHADO: 'Falhados', PENDENTE: 'Pendentes', ENVIADO: 'Enviados' } as const;
const CLASSES = { FALHADO: 'erro', PENDENTE: 'aviso', A_ENVIAR: 'aviso', ENVIADO: 'ok' } as const;

export default async function PaginaEmails({ params, searchParams }: { searchParams: Promise<{ estado?: string; pagina?: string }> } & { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  await exigirAdminPagina('/administracao/emails');
  const { estado: bruto } = await searchParams;
  const estado = ESTADOS.find((e) => e === bruto);
  const pagina = lerPagina((await searchParams).pagina);
  const emails = await listarEmails(estado, pagina);
  return (
    <>
      <div className="admin__filtros">
        <Link href="/administracao/emails" className={!estado ? 'activa' : undefined}>{t('Todos')}</Link>
        {ESTADOS.map((e) => <Link key={e} href={`/administracao/emails?estado=${e}`} className={e === estado ? 'activa' : undefined}>{t(ROTULOS[e])}</Link>)}
      </div>
      {emails.length === 0 ? <p className="vazio">{t('Sem emails neste filtro.')}</p> : (
        <div className="tabela-rolavel">
          <table className="tabela">
            <thead><tr><th>{t('Data')}</th><th>{t('Para')}</th><th>{t('Assunto')}</th><th>{t('Estado')}</th><th>{t('Tentativas')}</th><th><span className="so-leitores">{t('Acção')}</span></th></tr></thead>
            <tbody>
              {emails.map((e) => (
                <tr key={e.id}>
                  <td>{formatarDataHora(e.criadoEm, idioma)}</td><td>{e.para}</td>
                  <td>{e.assunto}{e.erro && <><br /><small className="admin__motivo">{e.erro}</small></>}</td>
                  <td><span className={`etiqueta etiqueta--${CLASSES[e.estado]}`}>{e.estado.toLowerCase().replace('_', ' ')}</span></td>
                  <td>{e.tentativas}</td>
                  <td>{e.estado !== 'A_ENVIAR' && <BotaoAccao url={`/api/admin/emails/${e.id}/reenviar`} rotulo={t('Reenviar')} classe="botao--cinza" />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Paginacao pagina={pagina} paginas={await paginasEmails(estado)} caminho="/administracao/emails" params={{ estado }} />
    </>
  );
}
