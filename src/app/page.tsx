import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { CartaoEvento } from '@/componentes/eventos/CartaoEvento';
import { CartaoAnuncio } from '@/componentes/publicidade/CartaoAnuncio';
import { BarraPesquisa } from '@/componentes/ui/BarraPesquisa';
import { EsqueletoGrelha } from '@/componentes/ui/Esqueletos';
import { destaquesEmCache } from '@/servidor/cache/consultas';
import { listarAnuncios } from '@/servidor/servicos/campanhas';

/** Página servida de cache e regenerada em segundo plano (e imediatamente quando os eventos mudam). */
export const revalidate = 60;

async function Destaques() {
  const destaques = await destaquesEmCache();
  if (destaques.length === 0) return <p className="vazio">Ainda não há eventos em destaque.</p>;
  return (
    <div className="grelha-eventos grelha-eventos--inicio">
      {destaques.slice(0, 7).map((e, i) => <CartaoEvento key={e.id} evento={e} prioridade={i < 7} />)}
    </div>
  );
}

/** Eventos publicitados com o pacote Premium. Se a consulta falhar ou não houver nenhum, a secção simplesmente não aparece. */
async function Publicitados() {
  const anuncios = await listarAnuncios({ soPaginaInicial: true, limite: 6 }).catch(() => []);
  if (anuncios.length === 0) return null;
  return (
    <section className="contentor destaques destaques--pub" aria-labelledby="t-publicitados">
      <div className="destaques__lista">
        <h2 className="titulo-seccao" id="t-publicitados">Eventos Publicitados</h2>
        <div className="grelha-eventos grelha-eventos--inicio">{anuncios.map((a) => <CartaoAnuncio key={a.id} anuncio={a} />)}</div>
        <Link href="/anuncios" className="destaques__mais">Ver mais...</Link>
      </div>
    </section>
  );
}

export default function PaginaInicial() {
  return (
    <>
      <section className="heroi" aria-label="Billet">
        <div className="heroi__foto heroi__foto--esquerda">
          <Image src="/imagens/heroi-esquerda.jpg" alt="" fill priority sizes="(max-width: 860px) 100vw, 50vw" quality={80} />
        </div>
        <div className="heroi__foto heroi__foto--direita">
          <Image src="/imagens/heroi-direita.jpg" alt="" fill priority sizes="50vw" quality={80} />
        </div>
        <h1 className="heroi__titulo">
          <span>Cada evento</span>
          <span className="amarelo">a um ingresso de distância.</span>
        </h1>
        <BarraPesquisa accao="/pesquisa" placeholder="Pesquisar por eventos, artistas, locais..." />
      </section>

      <section className="contentor destaques" aria-labelledby="t-destaques">
        <div className="destaques__lista">
          <h2 className="titulo-seccao" id="t-destaques">Eventos em Destaque</h2>
          <Suspense fallback={<EsqueletoGrelha n={6} className="grelha-eventos--inicio" />}>
            <Destaques />
          </Suspense>
          <Link href="/destaques" className="destaques__mais">Ver mais...</Link>
        </div>
        <p className="destaques__lema" aria-hidden="true">
          <span>Esteja</span>
          <span>por</span>
          <span>dentro</span>
        </p>
      </section>

      <Suspense fallback={null}>
        <Publicitados />
      </Suspense>
    </>
  );
}
