import type { InfluenciadorPublico } from '@/tipos';

const REDES = [
  ['instagram', 'Instagram', 'https://instagram.com/'], ['tiktok', 'TikTok', 'https://www.tiktok.com/@'],
  ['youtube', 'YouTube', 'https://www.youtube.com/@'], ['facebook', 'Facebook', 'https://facebook.com/'],
] as const;

/** Ligações para as redes do influenciador (abrem noutro separador). */
export function RedesInfluenciador({ i }: { i: Pick<InfluenciadorPublico, 'instagram' | 'tiktok' | 'youtube' | 'facebook'> }) {
  const activas = REDES.filter(([k]) => i[k]);
  if (activas.length === 0) return null;
  return (
    <p className="pub-redes">
      {activas.map(([k, rotulo, base]) => (
        <a key={k} href={`${base}${encodeURIComponent(i[k]!)}`} target="_blank" rel="noopener noreferrer nofollow">{rotulo}</a>
      ))}
    </p>
  );
}
