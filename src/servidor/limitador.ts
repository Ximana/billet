import { ErroAplicacao } from './erros';

const janelas = new Map<string, { n: number; ate: number }>();

/**
 * Limitador simples em memória (por instância). Para vários servidores, trocar por Redis/Upstash.
 */
export function limitar(chave: string, maximo: number, janelaMs: number) {
  const agora = Date.now();
  const actual = janelas.get(chave);
  if (!actual || actual.ate < agora) {
    janelas.set(chave, { n: 1, ate: agora + janelaMs });
    return;
  }
  if (++actual.n > maximo) throw new ErroAplicacao('Demasiadas tentativas. Aguarde um momento e tente novamente.', 429);
}
