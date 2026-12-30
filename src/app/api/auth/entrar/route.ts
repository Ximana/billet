import { confirmarCodigoAcesso, enviarCodigoAcesso, exigeCodigo } from '@/servidor/autenticacao/doisFactores';
import { iniciarSessao } from '@/servidor/autenticacao/sessao';
import { ip, json, lerJson, manipulador } from '@/servidor/http';
import { limitar } from '@/servidor/limitador';
import { autenticarUtilizador } from '@/servidor/servicos/utilizadores';
import { esquemaEntrada } from '@/servidor/validacao/esquemas';

export const POST = manipulador(async (req) => {
  const { email, palavraPasse, codigo } = esquemaEntrada.parse(await lerJson(req));
  await limitar(`entrar-ip:${ip(req)}`, 30, 15 * 60_000);
  await limitar(`entrar:${ip(req)}:${email}`, 8, 15 * 60_000);
  // Por conta, independentemente do IP: trava ataques distribuídos.
  await limitar(`entrar-conta:${email}`, 20, 15 * 60_000);
  const utilizador = await autenticarUtilizador(email, palavraPasse);
  if (exigeCodigo(utilizador)) {
    if (!codigo) {
      await limitar(`codigo:${email}`, 5, 15 * 60_000);
      await enviarCodigoAcesso(utilizador);
      return json({ precisaCodigo: true }, 202);
    }
    await confirmarCodigoAcesso(utilizador.id, codigo);
  }
  await iniciarSessao(utilizador);
  return json(utilizador);
});
