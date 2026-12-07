import 'server-only';
import { existsSync } from 'node:fs';
import path from 'node:path';

const memo = new Map<string, boolean>();

/**
 * Indica se existe uma imagem em `public/` (ex.: «imagens/heroi.jpg»). Evita pedir ao navegador ficheiros
 * que dariam 404 (cada 404 é um pedido de rede desperdiçado). Em produção o resultado fica memorizado.
 */
export function existeImagemPublica(relativo: string): boolean {
  const ficheiro = path.join(process.cwd(), 'public', relativo);
  if (process.env.NODE_ENV !== 'production') return existsSync(ficheiro);
  let r = memo.get(relativo);
  if (r === undefined) memo.set(relativo, (r = existsSync(ficheiro)));
  return r;
}
