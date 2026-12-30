import { exigirUtilizador } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { limitar } from '@/servidor/limitador';
import { reenviarVerificacao } from '@/servidor/servicos/utilizadores';

export const POST = manipulador(async () => {
  const utilizador = await exigirUtilizador();
  await limitar(`reenviar-verificacao:${utilizador.id}`, 3, 15 * 60_000);
  await reenviarVerificacao(utilizador.id);
  return json({ ok: true });
});
