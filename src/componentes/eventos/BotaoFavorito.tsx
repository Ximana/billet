'use client';

import { useFavoritos } from '@/contextos/FavoritosContexto';
import { IconeCoracao } from '@/componentes/ui/Icones';

export function BotaoFavorito({ eventoId, titulo }: { eventoId: string; titulo: string }) {
  const { favoritos, alternar } = useFavoritos();
  const activo = favoritos.has(eventoId);

  return (
    <button
      type="button"
      className={`favorito${activo ? ' favorito--activo' : ''}`}
      aria-pressed={activo}
      aria-label={activo ? `Remover ${titulo} dos favoritos` : `Guardar ${titulo} nos favoritos`}
      onClick={() => alternar(eventoId)}
    >
      <IconeCoracao cheio={activo} width={22} height={22} />
    </button>
  );
}
