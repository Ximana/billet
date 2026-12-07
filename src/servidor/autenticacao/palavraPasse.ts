import 'server-only';
import bcrypt from 'bcryptjs';

export const gerarHash = (palavraPasse: string) => bcrypt.hash(palavraPasse, 12);
export const verificarPalavraPasse = (palavraPasse: string, hash: string) => bcrypt.compare(palavraPasse, hash);
/** Hash fictício: mantém o tempo de resposta igual quando o email não existe. */
export const HASH_FICTICIO = '$2a$12$C6UzMDM.H6dfI/f/IKcEeO5G5mHq7sN7m1u0b5m9eZbQJrQy8pZxS';
