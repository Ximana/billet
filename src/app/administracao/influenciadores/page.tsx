import type { Metadata } from 'next';
import Link from 'next/link';
import { BotaoAccao } from '@/componentes/administracao/BotaoAccao';
import { BotaoDecidirComMotivo } from '@/componentes/administracao/BotaoDecidirComMotivo';
import { Avatar } from '@/componentes/publicidade/Avatar';
import { RedesInfluenciador } from '@/componentes/publicidade/RedesInfluenciador';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { listarInfluenciadoresAdmin } from '@/servidor/servicos/influenciadores';
import { formatarKz } from '@/utilitarios/formatar';

export const metadata: Metadata = { title: 'Influenciadores' };
export const dynamic = 'force-dynamic';

const ESTADOS = ['PENDENTE', 'APROVADO', 'RECUSADO', 'SUSPENSO'] as const;
const ROTULOS = { PENDENTE: 'Pendentes', APROVADO: 'Aprovados', RECUSADO: 'Recusados', SUSPENSO: 'Suspensos' } as const;

export default async function PaginaInfluenciadoresAdmin({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  await exigirAdminPagina('/administracao/influenciadores');
  const { estado: bruto } = await searchParams;
  const estado = ESTADOS.find((e) => e === bruto) ?? 'PENDENTE';
  const lista = await listarInfluenciadoresAdmin(estado);
  const url = (id: string) => `/api/admin/influenciadores/${id}/decisao`;
  return (
    <>
      <div className="admin__filtros" role="tablist">
        {ESTADOS.map((e) => <Link key={e} href={`/administracao/influenciadores?estado=${e}`} className={e === estado ? 'activa' : undefined}>{ROTULOS[e]}</Link>)}
      </div>
      {lista.length === 0 ? <p className="vazio">Nenhum influenciador neste estado.</p> : (
        <ul className="admin__lista">
          {lista.map((i) => (
            <li key={i.id} className="admin__item">
              <div className="admin__item-cabecalho">
                <div className="pub-admin-perfil">
                  <Avatar nome={i.nomeArtistico} foto={i.foto} tamanho={56} />
                  <div>
                    <h2>{i.nomeArtistico}</h2>
                    <p>{i.nicho} · {i.cidade} · {i.seguidores.toLocaleString('pt-AO')} seguidores · cachê de referência {formatarKz(i.cacheBase)}</p>
                    <p>{i.utilizador.nome} · {i.utilizador.email}{i.utilizador.contacto && ` · ${i.utilizador.contacto}`}</p>
                    <RedesInfluenciador i={i} />
                    <p>{i.descricao}</p>
                    {i.motivoRecusa && <p className="admin__motivo">Motivo: {i.motivoRecusa}</p>}
                  </div>
                </div>
                <div className="admin__accoes">
                  {(estado === 'PENDENTE' || estado === 'RECUSADO' || estado === 'SUSPENSO') && <BotaoAccao url={url(i.id)} corpo={{ decisao: 'APROVADO' }} rotulo={estado === 'PENDENTE' ? 'Aprovar' : 'Aprovar agora'} />}
                  {estado === 'PENDENTE' && <BotaoDecidirComMotivo url={url(i.id)} decisao="RECUSADO" rotulo="Recusar" titulo={`Recusar ${i.nomeArtistico}`} />}
                  {estado === 'APROVADO' && <BotaoDecidirComMotivo url={url(i.id)} decisao="SUSPENSO" rotulo="Suspender" titulo={`Suspender ${i.nomeArtistico}`} />}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
