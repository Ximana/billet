import type { Metadata } from 'next';
import { BotaoAccao } from '@/componentes/administracao/BotaoAccao';
import { BotaoModal } from '@/componentes/ui/BotaoModal';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { listarCategoriasAdmin } from '@/servidor/servicos/gestaoCategorias';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Categorias') };
}

const URL_API = '/api/admin/categorias';
const COR = 'linear-gradient(160deg,#1e88e5,#0d47a1)';

export default async function PaginaCategoriasAdmin({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  await exigirAdminPagina('/administracao/categorias');
  const l = await listarCategoriasAdmin();
  const campos = (nome = '', gradiente = COR) => [{ nome: 'nome', rotulo: t('Nome'), valor: nome }, { nome: 'gradiente', rotulo: t('Cor (degradê CSS)'), valor: gradiente }];
  return (
    <>
      <BotaoModal url={URL_API} extra={{ accao: 'GUARDAR' }} rotulo={t('Nova categoria')} titulo={t('Nova categoria')} confirmar={t('Guardar')} campos={campos()} />
      <div className="tabela-rolavel">
        <table className="tabela">
          <thead><tr><th>{t('Nome')}</th><th>{t('Ordem')}</th><th><span className="so-leitores">{t('Acção')}</span></th></tr></thead>
          <tbody>
            {l.map((c, i) => (
              <tr key={c.id}>
                <td>{c.nome}</td>
                <td>
                  {i > 0 && <BotaoAccao url={URL_API} corpo={{ accao: 'MOVER', id: c.id, sentido: -1 }} rotulo="↑" classe="botao--cinza" />}
                  {i < l.length - 1 && <BotaoAccao url={URL_API} corpo={{ accao: 'MOVER', id: c.id, sentido: 1 }} rotulo="↓" classe="botao--cinza" />}
                </td>
                <td>
                  <BotaoModal url={URL_API} extra={{ accao: 'GUARDAR', id: c.id }} rotulo={t('Editar')} titulo={t('Editar')} confirmar={t('Guardar')} classe="botao--amarelo" campos={campos(c.nome, c.gradiente)} />
                  {!c.usada && <BotaoAccao url={URL_API} corpo={{ accao: 'APAGAR', id: c.id }} rotulo={t('Apagar')} classe="botao--vermelho" confirmacao={t('Apagar esta categoria?')} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
