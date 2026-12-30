import type { Metadata } from 'next';
import { Paginacao } from '@/componentes/ui/Paginacao';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { bd } from '@/servidor/bd';
import { formatarDataHora } from '@/utilitarios/formatar';
import { POR_PAGINA_ADMIN, lerPagina, totalPaginas } from '@/utilitarios/paginacao';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Registo') };
}

export default async function PaginaRegisto({ params, searchParams }: { params: Promise<{ idioma: string }>; searchParams: Promise<{ pagina?: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  await exigirAdminPagina('/administracao/registo');
  const pagina = lerPagina((await searchParams).pagina);
  const [linhas, total] = await Promise.all([
    bd.registoAccao.findMany({ orderBy: { criadoEm: 'desc' }, skip: (pagina - 1) * POR_PAGINA_ADMIN, take: POR_PAGINA_ADMIN }),
    bd.registoAccao.count(),
  ]);
  if (total === 0) return <p className="vazio">{t('Ainda não há acções registadas.')}</p>;
  return (
    <>
      <div className="tabela-rolavel">
        <table className="tabela">
          <thead><tr><th>{t('Data')}</th><th>{t('Quem')}</th><th>{t('Acção')}</th><th>{t('Alvo')}</th><th>{t('Detalhe')}</th></tr></thead>
          <tbody>
            {linhas.map((r) => <tr key={r.id}><td>{formatarDataHora(r.criadoEm.toISOString(), idioma)}</td><td>{r.actorEmail}</td><td><code>{r.accao}</code></td><td>{r.alvo}</td><td>{r.detalhe}</td></tr>)}
          </tbody>
        </table>
      </div>
      <Paginacao pagina={pagina} paginas={totalPaginas(total)} caminho="/administracao/registo" />
    </>
  );
}
