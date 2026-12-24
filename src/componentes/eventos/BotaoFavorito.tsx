'use client';

import { useFavoritos } from '@/contextos/FavoritosContexto';
import { IconeCoracao } from '@/componentes/ui/Icones';
import { useT } from '@/i18n/cliente';

export function BotaoFavorito({ eventoId, titulo }: { eventoId: string; titulo: string }) {
  const t = useT();
  const { favoritos, alternar } = useFavoritos();
  const activo = favoritos.has(eventoId);

  return (
    <button
      type="button"
      className={`favorito${activo ? ' favorito--activo' : ''}`}
      aria-pressed={activo}
      aria-label={activo ? t('Remover {titulo} dos favoritos', { titulo }) : t('Guardar {titulo} nos favoritos', { titulo })}
      onClick={() => alternar(eventoId)}
    >
      <IconeCoracao cheio={activo} width={22} height={22} />
    </button>
  );
}
