import { z } from 'zod';
import { obterUtilizadorActual } from '@/servidor/autenticacao/sessao';
import { bd } from '@/servidor/bd';
import { json, lerJson, manipulador } from '@/servidor/http';
import { limitar } from '@/servidor/limitador';

const texto = z.string().max(200);
const esquema = z.object({
  favoritos: z.array(texto).max(200),
  carrinho: z.array(z.object({
    eventoId: texto, tipoId: texto, quantidade: z.number().int().min(1).max(100), titulo: texto, tipoNome: texto,
    preco: z.number().int().min(0), periodo: texto, local: z.string().max(400), limite: z.number().int().optional(),
    dataInicio: texto.optional(), dataFim: texto.optional(),
  })).max(50),
});

export const GET = manipulador(async () => {
  const u = await obterUtilizadorActual();
  if (!u) return json(null);
  const p = await bd.utilizador.findUniqueOrThrow({ where: { id: u.id }, select: { favoritos: true, carrinho: true } });
  return json({ favoritos: p.favoritos, carrinho: p.carrinho ?? [] });
});

export const PUT = manipulador(async (req) => {
  const u = await obterUtilizadorActual();
  if (!u) return json(null, 401);
  await limitar(`preferencias:${u.id}`, 300, 10 * 60_000);
  const d = esquema.parse(await lerJson(req));
  await bd.utilizador.update({ where: { id: u.id }, data: d });
  return json({ ok: true });
});
