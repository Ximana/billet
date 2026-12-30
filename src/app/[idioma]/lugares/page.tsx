import type { Metadata } from 'next';
import { seo } from '@/utilitarios/seo';
import Link from 'next/link';
import { CartaoEspaco } from '@/componentes/lugares/CartaoEspaco';
import { listarEspacos } from '@/servidor/servicos/espacos';
import { PROVINCIAS, TIPOS_ESPACO } from '@/utilitarios/espacos';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const { idioma } = await params; const t = tradutor(idioma);
  return seo(idioma, '/lugares', { titulo: t('Lugares para evento'), descricao: t('Encontre o espaço ideal para o seu evento: salões, auditórios, hotéis, jardins e mais.') });
}

type Pesquisa = { q?: string; provincia?: string; tipo?: string; capacidade?: string; preco?: string };
const numero = (v?: string) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined; };

export default async function PaginaLugares({ params, searchParams }: { searchParams: Promise<Pesquisa> } & { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const p = await searchParams;
  const provincia = PROVINCIAS.find((x) => x === p.provincia);
  const tipo = TIPOS_ESPACO.find((x) => x === p.tipo);
  const espacos = await listarEspacos({ q: p.q?.slice(0, 80), provincia, tipo, capacidadeMin: numero(p.capacidade), precoMax: numero(p.preco) });
  const filtrado = !!(p.q || provincia || tipo || p.capacidade || p.preco);
  return (
    <section className="contentor">
      <h1 className="titulo-seccao">{t('Lugares para evento')}</h1>
      <p className="migalhas">{t('Procure o espaço ideal e fale directamente com o proprietário.')}</p>
      <p className="lugar-accoes"><Link href="/lugares/cadastrar" className="botao botao--amarelo">{t('Cadastrar o meu espaço')}</Link> <Link href="/lugares/meus" className="botao botao--contorno">{t('Os meus espaços')}</Link></p>
      <form className="lugar-filtros" method="get" role="search">
        <input name="q" defaultValue={p.q} placeholder={t('Nome, bairro ou cidade')} aria-label={t('Pesquisar')} maxLength={80} />
        <select name="provincia" defaultValue={provincia ?? ''} aria-label={t('Província')}><option value="">{t('Todas as províncias')}</option>{PROVINCIAS.map((x) => <option key={x}>{x}</option>)}</select>
        <select name="tipo" defaultValue={tipo ?? ''} aria-label={t('Tipo de espaço')}><option value="">{t('Todos os tipos')}</option>{TIPOS_ESPACO.map((x) => <option key={x} value={x}>{t(x)}</option>)}</select>
        <input name="capacidade" type="number" min={1} inputMode="numeric" defaultValue={p.capacidade} placeholder={t('Nº de pessoas')} aria-label={t('Capacidade mínima')} />
        <input name="preco" type="number" min={1} inputMode="numeric" defaultValue={p.preco} placeholder={t('Preço máx. (Kz/dia)')} aria-label={t('Preço máximo por dia')} />
        <button type="submit" className="botao botao--amarelo">{t('Procurar')}</button>
        {filtrado && <Link href="/lugares" className="botao botao--contorno">{t('Limpar')}</Link>}
      </form>
      {espacos.length === 0 ? (
        <p className="vazio">{filtrado ? t('Nenhum espaço corresponde à sua pesquisa.') : t('Ainda não há espaços publicados.')} <Link href="/lugares/cadastrar">{t('Cadastre o seu espaço')}</Link></p>
      ) : (
        <><h2 className="so-leitores">{t('Lugares para evento')}</h2><div className="grelha-eventos">{espacos.map((e, i) => <CartaoEspaco key={e.id} espaco={e} prioridade={i < 6} />)}</div></>
      )}
    </section>
  );
}
