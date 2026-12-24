'use client';

import type { InfluenciadorPublico } from '@/tipos';
import { formatarKz } from '@/utilitarios/formatar';
import { CACHE_MINIMO, COMISSAO_PERCENTAGEM, MAX_INFLUENCIADORES_POR_CAMPANHA } from '@/utilitarios/publicidade';
import { Avatar } from './Avatar';
import { RedesInfluenciador } from './RedesInfluenciador';
import { useIdioma, useT } from '@/i18n/cliente';

/** id → oferta inicial (texto). Se vazia, usa-se o cachê de referência do influenciador. */
export type Escolhas = Record<string, string>;

interface Props {
  influenciadores: InfluenciadorPublico[];
  escolhas: Escolhas;
  aoAlterar: (e: Escolhas) => void;
  /** Quantos já existem na campanha (contam para o máximo). */
  ja?: number;
}

export function SeletorInfluenciadores({ influenciadores, escolhas, aoAlterar, ja = 0 }: Props) {
  const idioma = useIdioma(); const t = useT();
  const n = Object.keys(escolhas).length;
  const cheio = n + ja >= MAX_INFLUENCIADORES_POR_CAMPANHA;

  function alternar(i: InfluenciadorPublico) {
    const { [i.id]: _removido, ...resto } = escolhas;
    aoAlterar(i.id in escolhas ? resto : { ...escolhas, [i.id]: String(i.cacheBase) });
  }

  if (influenciadores.length === 0) return <p className="vazio">{t('Ainda não há influenciadores disponíveis. Pode publicitar apenas no site e nas redes da Billet.')}</p>;

  return (
    <div>
      <p className="pub-ajuda">{t('Escolha até {MAX_INFLUENCIADORES_POR_CAMPANHA} influenciadores e diga quanto oferece. Eles aceitam, recusam ou propõem outro valor, e a negociação faz-se aqui, pela Billet. A Billet retém {COMISSAO_PERCENTAGEM}% do cachê acordado.', { MAX_INFLUENCIADORES_POR_CAMPANHA, COMISSAO_PERCENTAGEM })}</p>
      <ul className="pub-influenciadores">
        {influenciadores.map((i) => {
          const marcado = i.id in escolhas;
          const valor = Number(escolhas[i.id]);
          return (
            <li key={i.id} className={marcado ? 'pub-influenciador pub-influenciador--activo' : 'pub-influenciador'}>
              <label className="pub-influenciador__topo">
                <input type="checkbox" checked={marcado} disabled={!marcado && cheio} onChange={() => alternar(i)} />
                <Avatar nome={i.nomeArtistico} foto={i.foto} />
                <span className="pub-influenciador__nome">
                  <strong>{i.nomeArtistico}</strong>
                  <small>{t('{nicho} · {cidade} · {valor} seguidores', { nicho: i.nicho, cidade: i.cidade, valor: i.seguidores.toLocaleString(idioma === 'en' ? 'en-GB' : idioma) })}</small>
                </span>
              </label>
              <RedesInfluenciador i={i} />
              <p className="pub-influenciador__cache">{t('Cachê de referência:')}{' '}<strong>{formatarKz(i.cacheBase, idioma)}</strong></p>
              {marcado && (
                <label className="pub-oferta">
                  <span>{t('A sua oferta (Kz)')}</span>
                  <input
                    type="number" inputMode="numeric" min={CACHE_MINIMO} step={1000} value={escolhas[i.id]}
                    onChange={(e) => aoAlterar({ ...escolhas, [i.id]: e.target.value })}
                    aria-invalid={!!escolhas[i.id] && valor < CACHE_MINIMO}
                  />
                </label>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
