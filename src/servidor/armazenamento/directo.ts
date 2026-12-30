import 'server-only';
import { randomUUID } from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import { bd } from '../bd';
import { ErroAplicacao } from '../erros';
import { credenciaisCloudinary, pastaCloudinary } from './configuracao';
import { MAX_VIDEO } from './processar';

/**
 * Envio directo do navegador para o Cloudinary (os vídeos não cabem no limite de 4,5 MB de um pedido na Vercel).
 * O nome do ficheiro começa pelo id de quem pede a assinatura: ninguém anexa ficheiros de outra conta.
 */
export function assinarEnvioVideo(utilizadorId: string) {
  const c = credenciaisCloudinary();
  if (!c) return { directo: false as const };
  const campos = {
    allowed_formats: 'mp4,webm', folder: pastaCloudinary(), public_id: `${utilizadorId}-${randomUUID()}`,
    tags: 'billet', timestamp: String(Math.floor(Date.now() / 1000)),
  };
  const signature = cloudinary.utils.api_sign_request(campos, c.api_secret);
  return {
    directo: true as const,
    url: `https://api.cloudinary.com/v1_1/${c.cloud_name}/video/upload`,
    campos: { ...campos, api_key: c.api_key, signature },
  };
}

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Confirma que cada URL é um vídeo desta conta, existe no Cloudinary, respeita o tamanho e ainda não foi usado. */
export async function validarVideosCarregados(urls: string[], utilizadorId: string): Promise<void> {
  if (urls.length === 0) return;
  const invalido = () => new ErroAplicacao('Um dos vídeos enviados não é válido. Volte a escolhê-lo.', 422);
  const c = credenciaisCloudinary();
  if (!c || new Set(urls).size !== urls.length) throw invalido();
  const padrao = new RegExp(
    `^https://res\\.cloudinary\\.com/${escapar(c.cloud_name)}/video/upload/(?:v\\d+/)?(${escapar(pastaCloudinary())}/${escapar(utilizadorId)}-[0-9a-f-]{36})\\.(?:mp4|webm)$`,
  );
  cloudinary.config({ ...c, secure: true });
  for (const url of urls) {
    const id = padrao.exec(url)?.[1];
    if (!id || (await bd.evento.findFirst({ where: { galeria: { has: url } }, select: { id: true } }))) throw invalido();
    const recurso = await cloudinary.api.resource(id, { resource_type: 'video' }).catch(() => null);
    if (!recurso) throw invalido();
    if (recurso.bytes > MAX_VIDEO) {
      await cloudinary.uploader.destroy(id, { resource_type: 'video', invalidate: true });
      throw new ErroAplicacao('Um dos vídeos excede o tamanho máximo permitido (50 MB).', 422);
    }
  }
}
