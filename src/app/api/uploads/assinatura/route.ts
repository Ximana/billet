import { assinarEnvioVideo } from '@/servidor/armazenamento/directo';
import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { limitar } from '@/servidor/limitador';

export const POST = manipulador(async () => {
  const utilizador = await exigirUtilizadorVerificado();
  await limitar(`assinatura:${utilizador.id}`, 20, 3_600_000);
  return json(assinarEnvioVideo(utilizador.id));
});
