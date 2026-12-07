import type { EventoResumo } from '@/tipos';
import { CartaoEvento } from './CartaoEvento';

/** Os primeiros cartões (visíveis sem rolar) carregam a imagem com prioridade; os outros em diferido. */
export function ListaEventos({ eventos, vazio, prioritarios = 4 }: { eventos: EventoResumo[]; vazio: string; prioritarios?: number }) {
  if (eventos.length === 0) return <p className="vazio">{vazio}</p>;
  return (
    <div className="grelha-eventos">
      {eventos.map((e, i) => <CartaoEvento key={e.id} evento={e} prioridade={i < prioritarios} />)}
    </div>
  );
}
