import type { Metadata } from 'next';
import { SeletorPapel } from '@/componentes/administracao/SeletorPapel';
import { BarraPesquisa } from '@/componentes/ui/BarraPesquisa';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { listarUtilizadores } from '@/servidor/servicos/administracao';
import { formatarDataHora } from '@/utilitarios/formatar';

export const metadata: Metadata = { title: 'Utilizadores' };

export default async function PaginaUtilizadores({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const eu = await exigirAdminPagina('/administracao/utilizadores');
  const { q = '' } = await searchParams;
  const utilizadores = await listarUtilizadores(q);
  return (
    <>
      <div className="barra-titulo"><BarraPesquisa accao="/administracao/utilizadores" placeholder="Pesquisar por nome ou email..." valorInicial={q} /></div>
      {utilizadores.length === 0 ? <p className="vazio">Nenhum utilizador encontrado.</p> : (
        <div className="tabela-rolavel">
          <table className="tabela">
            <thead><tr><th>Nome</th><th>Contacto</th><th>Registado em</th><th>Eventos</th><th>Ingressos</th><th>Papel</th></tr></thead>
            <tbody>
              {utilizadores.map((u) => (
                <tr key={u.id}>
                  <td>{u.nome}<br /><small>{u.email}</small> <span className={`etiqueta etiqueta--${u.emailVerificado ? 'ok' : 'aviso'}`}>{u.emailVerificado ? 'confirmado' : 'por confirmar'}</span></td><td>{u.contacto}</td><td>{formatarDataHora(u.criadoEm)}</td>
                  <td>{u.eventos}</td><td>{u.ingressos}</td>
                  <td><SeletorPapel id={u.id} papel={u.papel} eu={u.id === eu.id} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
