import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { BarraPesquisa } from '@/componentes/ui/BarraPesquisa';
import { IconeSeta } from '@/componentes/ui/Icones';
import { EsqueletoGrelha } from '@/componentes/ui/Esqueletos';
import { categoriasEmCache } from '@/servidor/cache/consultas';
import { existeImagemPublica } from '@/servidor/imagens';

export const metadata: Metadata = { title: 'Categorias' };

async function ListaCategorias({ q }: { q: string }) {
  const lista = await categoriasEmCache(q);
  if (lista.length === 0) return <p className="vazio">Nenhuma categoria corresponde a «{q}».</p>;
  return (
    <div className="grelha-categorias">
      {lista.map((c, i) => (
        <Link key={c.slug} href={`/categorias/${c.slug}`} className="categoria" style={{ background: c.gradiente }}>
          {existeImagemPublica(`imagens/categorias/${c.slug}.jpg`) && (
            <Image src={`/imagens/categorias/${c.slug}.jpg`} alt="" fill sizes="(max-width: 560px) 100vw, (max-width: 1100px) 50vw, 25vw"
              priority={i < 4} quality={70} className="categoria__imagem" />
          )}
          <span className="categoria__total">{c.total} {c.total === 1 ? 'Evento' : 'Eventos'}</span>
          <span className="categoria__nome">{c.nome} <IconeSeta width={18} height={18} /></span>
        </Link>
      ))}
    </div>
  );
}

export default async function PaginaCategorias({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams;
  return (
    <section className="contentor">
      <div className="barra-titulo">
        <h1 className="titulo-seccao">Esteja por dentro das categorias</h1>
        <BarraPesquisa accao="/categorias" placeholder="Pesquisar por categorias..." valorInicial={q} />
      </div>
      <Suspense key={q} fallback={<EsqueletoGrelha n={8} />}>
        <ListaCategorias q={q} />
      </Suspense>
    </section>
  );
}
