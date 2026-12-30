import { pedirApi } from '@/servicos/api';

type Assinatura = { directo: false } | { directo: true; url: string; campos: Record<string, string> };

/** Limite de um pedido à Vercel é 4,5 MB; deixa margem para os restantes campos. */
export const MAX_PEDIDO = 4 * 1024 * 1024;

/**
 * Envia os vídeos directamente para o Cloudinary e devolve os URLs. Sem Cloudinary (desenvolvimento),
 * devolve `directo: false` e os vídeos seguem no próprio formulário.
 */
export async function enviarVideos(videos: File[]): Promise<{ directo: boolean; urls: string[] }> {
  const urls: string[] = [];
  let directo = false;
  for (const ficheiro of videos) {
    const a = await pedirApi<Assinatura>('/api/uploads/assinatura', { metodo: 'POST' });
    if (!a.directo) return { directo: false, urls: [] };
    directo = true;
    const corpo = new FormData();
    Object.entries(a.campos).forEach(([c, v]) => corpo.append(c, v));
    corpo.append('file', ficheiro);
    const r = await fetch(a.url, { method: 'POST', body: corpo });
    if (!r.ok) throw new Error('video');
    urls.push(((await r.json()) as { secure_url: string }).secure_url);
  }
  return { directo, urls };
}
