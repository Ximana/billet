import type { Metadata } from 'next';
import Link from 'next/link';
import { BotaoAccao } from '@/componentes/administracao/BotaoAccao';
import { BotaoDecidirComMotivo } from '@/componentes/administracao/BotaoDecidirComMotivo';
import { Avatar } from '@/componentes/publicidade/Avatar';
import { RedesInfluenciador } from '@/componentes/publicidade/RedesInfluenciador';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { listarInfluenciadoresAdmin } from '@/servidor/servicos/influenciadores';
import { formatarKz } from '@/utilitarios/formatar';
import { Paginacao } from '@/componentes/ui/Paginacao';
import { lerPagina } from '@/utilitarios/paginacao';
import { paginasInfluenciadores } from '@/servidor/servicos/influenciadores';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Influenciadores') };
}
export const dynamic = 'force-dynamic';

const ESTADOS = ['PENDENTE', 'APROVADO', 'RECUSADO', 'SUSPENSO'] as const;
const ROTULOS = { PENDENTE: 'Pendentes', APROVADO: 'Aprovados', RECUSADO: 'Recusados', SUSPENSO: 'Suspensos' } as const;

export default async function PaginaInfluenciadoresAdmin({ params, searchParams }: { searchParams: Promise<{ estado?: string; pagina?: string }> } & { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  await exigirAdminPagina('/administracao/influenciadores');
  const { estado: bruto } = await searchParams;
  const estado = ESTADOS.find((e) => e === bruto) ?? 'PENDENTE';
  const pagina = lerPagina((await searchParams).pagina);
  const lista = await listarInfluenciadoresAdmin(estado, pagina);
  const url = (id: string) => `/api/admin/influenciadores/${id}/decisao`;
  return (
    <>
      <div className="admin__filtros">
        {ESTADOS.map((e) => <Link key={e} href={`/administracao/influenciadores?estado=${e}`} className={e === estado ? 'activa' : undefined}>{t(ROTULOS[e])}</Link>)}
      </div>
      {lista.length === 0 ? <p className="vazio">{t('Nenhum influenciador neste estado.')}</p> : (
        <ul className="admin__lista">
          {lista.map((i) => (
            <li key={i.id} className="admin__item">
              <div className="admin__item-cabecalho">
                <div className="pub-admin-perfil">
                  <Avatar nome={i.nomeArtistico} foto={i.foto} tamanho={56} />
                  <div>
                    <h2>{i.nomeArtistico}</h2>
                    <p>{t('{nicho} · {cidade} · {valor} seguidores · cachê de referência {valor2}', { nicho: i.nicho, cidade: i.cidade, valor: i.seguidores.toLocaleString(idioma === 'en' ? 'en-GB' : idioma), valor2: formatarKz(i.cacheBase, idioma) })}</p>
                    <p>{i.utilizador.nome} · {i.utilizador.email}{i.utilizador.contacto && ` · ${i.utilizador.contacto}`}</p>
                    <RedesInfluenciador i={i} />
                    <p>{i.descricao}</p>
                    {i.motivoRecusa && <p className="admin__motivo">{t('Motivo: {motivoRecusa}', { motivoRecusa: i.motivoRecusa })}</p>}
                  </div>
                </div>
                <div className="admin__accoes">
                  {(estado === 'PENDENTE' || estado === 'RECUSADO' || estado === 'SUSPENSO') && <BotaoAccao url={url(i.id)} corpo={{ decisao: 'APROVADO' }} rotulo={estado === 'PENDENTE' ? t('Aprovar') : t('Aprovar agora')} />}
                  {estado === 'PENDENTE' && <BotaoDecidirComMotivo url={url(i.id)} decisao="RECUSADO" rotulo={t('Recusar')} titulo={t('Recusar {nomeArtistico}', { nomeArtistico: i.nomeArtistico })} />}
                  {estado === 'APROVADO' && <BotaoDecidirComMotivo url={url(i.id)} decisao="SUSPENSO" rotulo={t('Suspender')} titulo={t('Suspender {nomeArtistico}', { nomeArtistico: i.nomeArtistico })} />}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Paginacao pagina={pagina} paginas={await paginasInfluenciadores(estado)} caminho="/administracao/influenciadores" params={{ estado }} />
    </>
  );
}
