import type { EventoResumo } from '@/tipos';
import { CartaoEvento } from './CartaoEvento';

/** Os primeiros cartões (visíveis sem rolar) carregam a imagem com prioridade; os outros em diferido. */
export function ListaEventos({ eventos, vazio, prioritarios = 4, titulo }: { eventos: EventoResumo[]; vazio: string; prioritarios?: number; /** Título só para leitores de ecrã, em páginas sem subtítulo. */ titulo?: string }) {
  if (eventos.length === 0) return <p className="vazio">{vazio}</p>;
  return (
    <>
    {titulo && <h2 className="so-leitores">{titulo}</h2>}
    <div className="grelha-eventos">
      {eventos.map((e, i) => <CartaoEvento key={e.id} evento={e} prioridade={i < prioritarios} />)}
    </div>
    </>
  );
}
