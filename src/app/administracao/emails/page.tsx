import type { Metadata } from 'next';
import Link from 'next/link';
import { BotaoAccao } from '@/componentes/administracao/BotaoAccao';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { listarEmails } from '@/servidor/servicos/administracao';
import { formatarDataHora } from '@/utilitarios/formatar';

export const metadata: Metadata = { title: 'Emails' };

const ESTADOS = ['FALHADO', 'PENDENTE', 'ENVIADO'] as const;
const ROTULOS = { FALHADO: 'Falhados', PENDENTE: 'Pendentes', ENVIADO: 'Enviados' } as const;
const CLASSES = { FALHADO: 'erro', PENDENTE: 'aviso', A_ENVIAR: 'aviso', ENVIADO: 'ok' } as const;

export default async function PaginaEmails({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  await exigirAdminPagina('/administracao/emails');
  const { estado: bruto } = await searchParams;
  const estado = ESTADOS.find((e) => e === bruto);
  const emails = await listarEmails(estado);
  return (
    <>
      <div className="admin__filtros">
        <Link href="/administracao/emails" className={!estado ? 'activa' : undefined}>Todos</Link>
        {ESTADOS.map((e) => <Link key={e} href={`/administracao/emails?estado=${e}`} className={e === estado ? 'activa' : undefined}>{ROTULOS[e]}</Link>)}
      </div>
      {emails.length === 0 ? <p className="vazio">Sem emails neste filtro.</p> : (
        <div className="tabela-rolavel">
          <table className="tabela">
            <thead><tr><th>Data</th><th>Para</th><th>Assunto</th><th>Estado</th><th>Tentativas</th><th /></tr></thead>
            <tbody>
              {emails.map((e) => (
                <tr key={e.id}>
                  <td>{formatarDataHora(e.criadoEm)}</td><td>{e.para}</td>
                  <td>{e.assunto}{e.erro && <><br /><small className="admin__motivo">{e.erro}</small></>}</td>
                  <td><span className={`etiqueta etiqueta--${CLASSES[e.estado]}`}>{e.estado.toLowerCase().replace('_', ' ')}</span></td>
                  <td>{e.tentativas}</td>
                  <td>{e.estado !== 'A_ENVIAR' && <BotaoAccao url={`/api/admin/emails/${e.id}/reenviar`} rotulo="Reenviar" classe="botao--cinza" />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
