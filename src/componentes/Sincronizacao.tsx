'use client';

import { useEffect, useRef } from 'react';
import { useCarrinho } from '@/contextos/CarrinhoContexto';
import { useFavoritos } from '@/contextos/FavoritosContexto';
import { useSessao } from '@/contextos/SessaoContexto';
import { pedirApi } from '@/servicos/api';
import { juntar, type Preferencias } from '@/utilitarios/sincronizacao';

/** Conta com a qual os dados deste navegador já estão sincronizados. */
const CHAVE = 'billet:sincronizado';
const marca = {
  ler: () => { try { return localStorage.getItem(CHAVE); } catch { return null; } },
  gravar: (v: string | null) => { try { if (v) localStorage.setItem(CHAVE, v); else localStorage.removeItem(CHAVE); } catch { /* sem armazenamento */ } },
};

/**
 * Favoritos e carrinho acompanham a conta.
 * - Primeira vez com esta conta neste navegador: junta os dois lados.
 * - Depois: a conta manda (para o que se apaga noutro aparelho não reaparecer) e cada alteração é enviada.
 * - Ao sair: limpa o navegador, que pode ser partilhado.
 */
export function Sincronizacao() {
  const { utilizador, pronta } = useSessao();
  const fav = useFavoritos();
  const car = useCarrinho();
  const id = utilizador?.id;
  const actual = useRef<Preferencias>({ favoritos: [], carrinho: [] });
  actual.current = { favoritos: [...fav.favoritos], carrinho: car.itens };
  /** Conteúdo igual ao da conta; null enquanto não se leu a conta. */
  const guardado = useRef<string | null>(null);
  const fila = useRef<Promise<unknown>>(Promise.resolve());
  const carregado = fav.carregado && car.carregado;

  /** Em fila, para o último estado ser sempre o último a chegar. */
  const enviar = (texto: string) => {
    guardado.current = texto;
    fila.current = fila.current.then(() => pedirApi('/api/preferencias', { metodo: 'PUT', corpo: JSON.parse(texto) })).catch(() => { guardado.current = ''; });
  };

  useEffect(() => {
    if (!pronta || !carregado) return;
    if (!utilizador) {
      guardado.current = null;
      if (marca.ler()) {
        marca.gravar(null);
        fav.substituir([]);
        car.substituir([]);
      }
      return;
    }
    if (!id) return; // sessão ainda por confirmar pelo servidor
    let activo = true;
    const antes = JSON.stringify(actual.current);
    pedirApi<Preferencias | null>('/api/preferencias').then((conta) => {
      if (!activo || !conta) return;
      const mudouEntretanto = JSON.stringify(actual.current) !== antes;
      const novo = marca.ler() === id && !mudouEntretanto ? conta : juntar(actual.current, conta);
      marca.gravar(id);
      fav.substituir(novo.favoritos);
      car.substituir(novo.carrinho);
      // O que veio só deste navegador tem de ir para a conta já: o estado local pode nem mudar.
      if (novo === conta) guardado.current = JSON.stringify(conta);
      else enviar(JSON.stringify(novo));
    }).catch(() => { /* sem rede: fica o que está no navegador */ });
    return () => { activo = false; };
  // Só quando muda a conta ou o armazenamento acaba de ser lido.
  }, [pronta, carregado, id, !!utilizador]); // eslint-disable-line react-hooks/exhaustive-deps

  const estado = JSON.stringify({ favoritos: [...fav.favoritos], carrinho: car.itens });
  useEffect(() => {
    if (!id || guardado.current === null || guardado.current === estado) return;
    enviar(estado);
  }, [estado, id]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
