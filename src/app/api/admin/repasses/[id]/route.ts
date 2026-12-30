import { registar } from '@/servidor/registo';
import { z } from 'zod';
import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { registarRepasse } from '@/servidor/servicos/repasses';

const esquema = z.object({
  comprovativo: z.string().trim().min(3, 'Indique o número do comprovativo.').max(120),
  valor: z.number().int().positive(),
});

/** Regista a transferência feita ao organizador (`id` é o do evento). */
export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  const admin = await exigirAdmin();
  const { comprovativo, valor } = esquema.parse(await lerJson(req));
  await registar(admin, 'repasse.organizador', id, comprovativo);
  return json(await registarRepasse(id, comprovativo, valor), 201);
});
