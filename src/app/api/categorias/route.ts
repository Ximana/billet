import { categoriasEmCache } from '@/servidor/cache/consultas';
import { CACHE_PUBLICA, json, manipulador } from '@/servidor/http';

export const GET = manipulador(async (req) => {
  const termo = new URL(req.url).searchParams.get('q') ?? '';
  return json(await categoriasEmCache(termo), 200, CACHE_PUBLICA);
});
