'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useFavoritos } from '@/contextos/FavoritosContexto';
import { pedirApi } from '@/servicos/api';
import type { EventoResumo } from '@/tipos';
import { EsqueletoGrelha } from '@/componentes/ui/Esqueletos';
import { IconeCoracao } from '@/componentes/ui/Icones';
import { CartaoEvento } from './CartaoEvento';
import { useT } from '@/i18n/cliente';

/** Os favoritos vivem no navegador (localStorage); aqui vão-se buscar ao servidor os dados dos eventos guardados. */
export function ListaFavoritos() {
  const t = useT();
  const { favoritos, carregado } = useFavoritos();
  const [eventos, setEventos] = useState<EventoResumo[] | null>(null);
  const [erro, setErro] = useState(false);

  // Só pede ao servidor quando o conjunto de ids muda por adição; remover um coração apenas esconde o cartão.
  const chave = useMemo(() => [...favoritos].sort().join(','), [favoritos]);
  const [pedidos, setPedidos] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    if (!carregado) return;
    const emFalta = [...favoritos].filter((id) => !pedidos.has(id));
    if (emFalta.length === 0) {
      setEventos((e) => e ?? []);
      return;
    }
    let activo = true;
    setErro(false);
    pedirApi<EventoResumo[]>(`/api/eventos?ids=${encodeURIComponent([...favoritos].join(','))}`)
      .then((lista) => {
        if (!activo) return;
        setEventos(lista);
        setPedidos(new Set(favoritos));
      })
      .catch(() => activo && setErro(true));
    return () => { activo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carregado, chave]);

  if (!carregado || (eventos === null && !erro && favoritos.size > 0)) return <EsqueletoGrelha n={Math.min(Math.max(favoritos.size, 4), 8)} />;
  if (erro) return <p className="vazio">{t('Não foi possível carregar os favoritos. Verifique a ligação e tente novamente.')}</p>;

  const visiveis = (eventos ?? []).filter((e) => favoritos.has(e.id));
  const indisponiveis = favoritos.size - visiveis.length;

  if (visiveis.length === 0) {
    return (
      <div className="favoritos-vazio">
        <IconeCoracao width={44} height={44} />
        <h2>{t('Ainda não guardou nenhum evento')}</h2>
        <p>{t('Toque no coração de um evento para o guardar aqui e encontrá-lo facilmente mais tarde.')}</p>
        <Link href="/pesquisa" className="botao botao--amarelo">{t('Explorar eventos')}</Link>
      </div>
    );
  }

  return (
    <>
      <p className="migalhas">{visiveis.length} {visiveis.length === 1 ? t('evento guardado') : t('eventos guardados')}</p>
      <h2 className="so-leitores">{t('Eventos')}</h2>
      <div className="grelha-eventos">
        {visiveis.map((e, i) => <CartaoEvento key={e.id} evento={e} prioridade={i < 4} />)}
      </div>
      {indisponiveis > 0 && (
        <p className="migalhas favoritos__nota">
          {indisponiveis === 1 ? t('1 evento guardado já não está disponível.') : t('{indisponiveis} eventos guardados já não estão disponíveis.', { indisponiveis })}
        </p>
      )}
    </>
  );
}
