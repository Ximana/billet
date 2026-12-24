'use client';

import { ImagemCloudinary } from '@/componentes/ui/ImagemCloudinary';
import type { EventoResumo } from '@/tipos';
import { useT } from '@/i18n/cliente';

interface Props {
  evento: Pick<EventoResumo, 'titulo' | 'gradiente' | 'imagem'>;
  grande?: boolean;
  /** Imagem visível logo ao abrir a página (LCP): carrega com prioridade. As restantes carregam em diferido. */
  prioridade?: boolean;
  tamanhos?: string;
}

/** Cartaz do evento: usa a imagem quando existe, senão o gradiente com o título. */
export function CartazEvento({ evento, grande = false, prioridade = false, tamanhos = '(max-width: 600px) 45vw, (max-width: 1100px) 22vw, 200px' }: Props) {
  const t = useT();
  return (
    <div className={`cartaz${grande ? ' cartaz--grande' : ''}`} style={{ background: evento.gradiente }}>
      {evento.imagem ? (
        <ImagemCloudinary src={evento.imagem} alt={t('Cartaz de {titulo}', { titulo: evento.titulo })} fill sizes={tamanhos} priority={prioridade} quality={75} proporcao="3:4" />
      ) : (
        <span className="cartaz__titulo">{evento.titulo}</span>
      )}
    </div>
  );
}
