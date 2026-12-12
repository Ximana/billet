import type { Metadata } from 'next';
import Link from 'next/link';
import { BotaoAccao } from '@/componentes/administracao/BotaoAccao';
import { BotaoRecusar } from '@/componentes/administracao/BotaoRecusar';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { listarEventosAdmin } from '@/servidor/servicos/administracao';
import { formatarDataHora, formatarKz, formatarPeriodoExtenso } from '@/utilitarios/formatar';

export const metadata: Metadata = { title: 'Eventos' };

const ESTADOS = ['PENDENTE', 'PUBLICADO', 'RECUSADO', 'ARQUIVADO'] as const;
const ROTULOS = { PENDENTE: 'Pendentes', PUBLICADO: 'Publicados', RECUSADO: 'Recusados', ARQUIVADO: 'Arquivados' } as const;

export default async function PaginaEventosAdmin({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  await exigirAdminPagina('/administracao/eventos');
  const { estado: bruto } = await searchParams;
  const estado = ESTADOS.find((e) => e === bruto) ?? 'PENDENTE';
  const eventos = await listarEventosAdmin(estado);

  return (
    <>
      <div className="admin__filtros" role="tablist">
        {ESTADOS.map((e) => (
          <Link key={e} href={`/administracao/eventos?estado=${e}`} className={e === estado ? 'activa' : undefined}>{ROTULOS[e]}</Link>
        ))}
      </div>

      {eventos.length === 0 ? <p className="vazio">Nenhum evento neste estado.</p> : (
        <ul className="admin__lista">
          {eventos.map(({ evento: e, dono, iban, criadoEm }) => (
            <li key={e.id} className="admin__item">
              <div className="admin__item-cabecalho">
                <div>
                  <h2>{e.titulo}</h2>
                  <p>{e.local} · {formatarPeriodoExtenso(e.dataInicio, e.dataFim)} · {e.horario} · {e.sessoes.length > 1 ? `${e.sessoes.length} sessões` : e.formato}</p>
                  {e.sessoes.length > 1 && <p>{e.sessoes.map((s, i) => `Sessão ${i + 1}: ${s.categoriaNome} · ${s.formato}`).join(' | ')}</p>}
                  <p>Organizador: {e.organizador.nome} ({dono.nome}, {dono.email}) · submetido em {formatarDataHora(criadoEm)}</p>
                  {e.motivoRecusa && <p className="admin__motivo">Motivo da recusa: {e.motivoRecusa}</p>}
                </div>
                <div className="admin__accoes">
                  {estado === 'PUBLICADO' && <Link href={`/evento/${e.id}`} className="botao botao--pequeno botao--contorno">Ver página</Link>}
                  {(estado === 'PENDENTE' || estado === 'RECUSADO') && (
                    <BotaoAccao url={`/api/admin/eventos/${e.id}/decisao`} corpo={{ decisao: 'PUBLICADO' }} rotulo={estado === 'RECUSADO' ? 'Aprovar agora' : 'Aprovar'} />
                  )}
                  {estado === 'PENDENTE' && <BotaoRecusar slug={e.id} titulo={e.titulo} />}
                  {estado === 'PUBLICADO' && (
                    <BotaoAccao url={`/api/admin/eventos/${e.id}/decisao`} corpo={{ decisao: 'ARQUIVADO' }} rotulo="Arquivar" classe="botao--vermelho"
                      confirmacao="Arquivar o evento? Deixa de estar visível e à venda (os ingressos já emitidos continuam válidos)." />
                  )}
                  {estado === 'ARQUIVADO' && <BotaoAccao url={`/api/admin/eventos/${e.id}/decisao`} corpo={{ decisao: 'PUBLICADO' }} rotulo="Republicar" />}
                </div>
              </div>
              <details>
                <summary>Detalhes</summary>
                <p>{e.descricao}</p>
                <p>Contacto: {e.organizador.contacto} · {e.organizador.email} · IBAN: {iban}</p>
                <table className="tabela">
                  <thead><tr><th>Ingresso</th><th>Preço</th><th>Lugares</th><th>Vendidos</th></tr></thead>
                  <tbody>{e.ingressos.map((t) => <tr key={t.id}><td>{t.nome}</td><td>{formatarKz(t.preco)}</td><td>{t.lugares}</td><td>{t.vendidos}</td></tr>)}</tbody>
                </table>
              </details>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
