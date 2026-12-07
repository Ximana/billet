import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { FicheiroPreparado } from './processar';

/**
 * Armazenamento em disco: só para desenvolvimento, testes e ficheiros antigos (anteriores ao Cloudinary).
 * Em produção os novos ficheiros vão para o Cloudinary (ver `index.ts`).
 */
export const PASTA = path.resolve(process.env.ARMAZENAMENTO_DIR ?? './armazenamento');
export const PREFIXO_LOCAL = '/api/ficheiros/';
export const NOME_VALIDO = /^[0-9a-f-]{36}\.(webp|jpg|png|mp4|webm)$/;

const CONTENT_TYPE: Record<string, string> = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', mp4: 'video/mp4', webm: 'video/webm' };

export async function guardarNoDisco(f: FicheiroPreparado): Promise<string> {
  await mkdir(PASTA, { recursive: true });
  const nome = `${randomUUID()}.${f.extensao}`;
  await writeFile(path.join(PASTA, nome), f.dados);
  return `${PREFIXO_LOCAL}${nome}`;
}

export async function apagarDoDisco(url: string): Promise<void> {
  const nome = url.slice(PREFIXO_LOCAL.length);
  if (!NOME_VALIDO.test(nome)) return;
  await rm(path.join(PASTA, nome), { force: true });
}

export async function lerDoDisco(nome: string): Promise<{ dados: Buffer; tipo: string } | null> {
  if (!NOME_VALIDO.test(nome)) return null;
  try {
    return { dados: await readFile(path.join(PASTA, nome)), tipo: CONTENT_TYPE[nome.split('.')[1]] };
  } catch {
    return null;
  }
}
