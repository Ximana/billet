import type { Metadata } from 'next';
import Link from 'next/link';
import { CartaoEspaco } from '@/componentes/lugares/CartaoEspaco';
import { listarEspacos } from '@/servidor/servicos/espacos';
import { PROVINCIAS, TIPOS_ESPACO } from '@/utilitarios/espacos';

export const metadata: Metadata = { title: 'Lugares para evento', description: 'Encontre o espaço ideal para o seu evento: salões, auditórios, hotéis, jardins e mais.' };

type Pesquisa = { q?: string; provincia?: string; tipo?: string; capacidade?: string; preco?: string };
const numero = (v?: string) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined; };

export default async function PaginaLugares({ searchParams }: { searchParams: Promise<Pesquisa> }) {
  const p = await searchParams;
  const provincia = PROVINCIAS.find((x) => x === p.provincia);
  const tipo = TIPOS_ESPACO.find((x) => x === p.tipo);
  const espacos = await listarEspacos({ q: p.q?.slice(0, 80), provincia, tipo, capacidadeMin: numero(p.capacidade), precoMax: numero(p.preco) });
  const filtrado = !!(p.q || provincia || tipo || p.capacidade || p.preco);
  return (
    <section className="contentor">
      <h1 className="titulo-seccao">Lugares para evento</h1>
      <p className="migalhas">Procure o espaço ideal e fale directamente com o proprietário.</p>
      <p className="lugar-accoes"><Link href="/lugares/cadastrar" className="botao botao--amarelo">Cadastrar o meu espaço</Link> <Link href="/lugares/meus" className="botao botao--contorno">Os meus espaços</Link></p>
      <form className="lugar-filtros" method="get" role="search">
        <input name="q" defaultValue={p.q} placeholder="Nome, bairro ou cidade" aria-label="Pesquisar" maxLength={80} />
        <select name="provincia" defaultValue={provincia ?? ''} aria-label="Província"><option value="">Todas as províncias</option>{PROVINCIAS.map((x) => <option key={x}>{x}</option>)}</select>
        <select name="tipo" defaultValue={tipo ?? ''} aria-label="Tipo de espaço"><option value="">Todos os tipos</option>{TIPOS_ESPACO.map((x) => <option key={x}>{x}</option>)}</select>
        <input name="capacidade" type="number" min={1} inputMode="numeric" defaultValue={p.capacidade} placeholder="Nº de pessoas" aria-label="Capacidade mínima" />
        <input name="preco" type="number" min={1} inputMode="numeric" defaultValue={p.preco} placeholder="Preço máx. (Kz/dia)" aria-label="Preço máximo por dia" />
        <button type="submit" className="botao botao--amarelo">Procurar</button>
        {filtrado && <Link href="/lugares" className="botao botao--contorno">Limpar</Link>}
      </form>
      {espacos.length === 0 ? (
        <p className="vazio">{filtrado ? 'Nenhum espaço corresponde à sua pesquisa.' : 'Ainda não há espaços publicados.'} <Link href="/lugares/cadastrar">Cadastre o seu espaço</Link></p>
      ) : (
        <div className="grelha-eventos">{espacos.map((e, i) => <CartaoEspaco key={e.id} espaco={e} prioridade={i < 6} />)}</div>
      )}
    </section>
  );
}
