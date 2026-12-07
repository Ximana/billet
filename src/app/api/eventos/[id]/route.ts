import { eventoEmCache } from '@/servidor/cache/consultas';
import { naoEncontrado } from '@/servidor/erros';
import { CACHE_PUBLICA, json, manipulador } from '@/servidor/http';

export const GET = manipulador<{ id: string }>(async (_req, { id }) => {
  const evento = await eventoEmCache(id);
  if (!evento) throw naoEncontrado('Evento não encontrado.');
  return json(evento, 200, CACHE_PUBLICA);
});
