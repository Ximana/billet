import type { Metadata } from 'next';
import Link from 'next/link';
import { BotaoAccao } from '@/componentes/administracao/BotaoAccao';
import { BotaoDecidirComMotivo } from '@/componentes/administracao/BotaoDecidirComMotivo';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { listarEspacosAdmin } from '@/servidor/servicos/espacos';
import { ROTULO_ESPACO } from '@/utilitarios/espacos';
import { formatarKz } from '@/utilitarios/formatar';
import { Paginacao } from '@/componentes/ui/Paginacao';
import { lerPagina } from '@/utilitarios/paginacao';
import { paginasEspacosAdmin } from '@/servidor/servicos/espacos';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Lugares') };
}
export const dynamic = 'force-dynamic';

const ESTADOS = ['PENDENTE', 'PUBLICADO', 'RECUSADO', 'ARQUIVADO'] as const;

export default async function PaginaLugaresAdmin({ params, searchParams }: { searchParams: Promise<{ estado?: string; pagina?: string }> } & { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  await exigirAdminPagina('/administracao/lugares');
  const { estado: bruto } = await searchParams;
  const estado = ESTADOS.find((e) => e === bruto) ?? 'PENDENTE';
  const pagina = lerPagina((await searchParams).pagina);
  const lista = await listarEspacosAdmin(estado, pagina);
  const url = (id: string) => `/api/admin/espacos/${id}/decisao`;
  return (
    <>
      <div className="admin__filtros">
        {ESTADOS.map((e) => <Link key={e} href={`/administracao/lugares?estado=${e}`} className={e === estado ? 'activa' : undefined}>{t(ROTULO_ESPACO[e])}</Link>)}
      </div>
      {lista.length === 0 ? <p className="vazio">{t('Nenhum espaço neste estado.')}</p> : (
        <ul className="admin__lista">
          {lista.map((e) => (
            <li key={e.id} className="admin__item">
              <div className="admin__item-cabecalho">
                <div>
                  <h2><Link href={`/lugares/${e.id}`}>{e.nome}</Link></h2>
                  <p>{t('{tipo} · {cidade}, {provincia} · {capacidade} pessoas ·', { tipo: e.tipo, cidade: e.cidade, provincia: e.provincia, capacidade: e.capacidade })}{' '}{e.preco ? formatarKz(e.preco, idioma) : t('sob consulta')}</p>
                  <p>{e.dono.nome} · {e.dono.email} · {e.contacto}</p>
                  <p>{e.descricao}</p>
                  {e.motivoRecusa && <p className="admin__motivo">{t('Motivo: {motivoRecusa}', { motivoRecusa: e.motivoRecusa })}</p>}
                </div>
                <div className="admin__accoes">
                  {(estado === 'PENDENTE' || estado === 'RECUSADO') && <BotaoAccao url={url(e.id)} corpo={{ decisao: 'PUBLICADO' }} rotulo={t('Aprovar')} />}
                  {(estado === 'PENDENTE' || estado === 'PUBLICADO') && <BotaoDecidirComMotivo url={url(e.id)} decisao="RECUSADO" rotulo={estado === 'PUBLICADO' ? t('Retirar') : t('Recusar')} titulo={t('Recusar {nome}', { nome: e.nome })} />}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Paginacao pagina={pagina} paginas={await paginasEspacosAdmin(estado)} caminho="/administracao/lugares" params={{ estado }} />
    </>
  );
}
