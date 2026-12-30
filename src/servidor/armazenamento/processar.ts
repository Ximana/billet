import sharp from 'sharp';
import { ErroAplicacao } from '../erros';

const IMAGENS = new Set(['image/jpeg', 'image/png', 'image/webp']);
const VIDEOS: Record<string, string> = { 'video/mp4': 'mp4', 'video/webm': 'webm' };
const MAX_IMAGEM = 8 * 1024 * 1024;
export const MAX_VIDEO = 50 * 1024 * 1024;
/** Lado máximo da imagem original guardada: cobre o maior ecrã servido (1600 px) e poupa envio e armazenamento. */
export const LADO_MAXIMO = 1600;

export interface FicheiroPreparado {
  tipo: 'imagem' | 'video';
  dados: Buffer;
  extensao: string;
}

/**
 * Valida e prepara um ficheiro carregado, antes de o enviar para o armazenamento.
 * Imagens: têm de ser imagens a sério (sharp rejeita bytes que não o sejam), são corrigidas de orientação,
 * reduzidas a 1600 px, convertidas para WebP e despojadas de metadados (EXIF/GPS).
 * Vídeos: só se validam tipo e tamanho.
 */
export async function prepararFicheiro(ficheiro: File): Promise<FicheiroPreparado> {
  if (IMAGENS.has(ficheiro.type)) {
    if (ficheiro.size > MAX_IMAGEM) throw new ErroAplicacao(`«${ficheiro.name}» excede o tamanho máximo permitido (8 MB).`, 422);
    try {
      const dados = await sharp(Buffer.from(await ficheiro.arrayBuffer()), { limitInputPixels: 50_000_000 })
        .rotate()
        .resize({ width: LADO_MAXIMO, height: LADO_MAXIMO, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer();
      return { tipo: 'imagem', dados, extensao: 'webp' };
    } catch {
      throw new ErroAplicacao(`«${ficheiro.name}» não é uma imagem válida.`, 422);
    }
  }

  const extensao = VIDEOS[ficheiro.type];
  if (!extensao) throw new ErroAplicacao('Formato não suportado. Use JPG, PNG, WebP, MP4 ou WebM.', 422);
  if (ficheiro.size > MAX_VIDEO) throw new ErroAplicacao(`«${ficheiro.name}» excede o tamanho máximo permitido (50 MB).`, 422);
  return { tipo: 'video', dados: Buffer.from(await ficheiro.arrayBuffer()), extensao };
}
