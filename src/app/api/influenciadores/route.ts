import { CACHE_PUBLICA, json, manipulador } from '@/servidor/http';
import { listarInfluenciadores } from '@/servidor/servicos/influenciadores';

/** Catálogo público de influenciadores aprovados (sem contactos). */
export const GET = manipulador(async () => json(await listarInfluenciadores(), 200, CACHE_PUBLICA));
