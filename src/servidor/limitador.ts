import 'server-only';
import { bd } from './bd';
import { ErroAplicacao } from './erros';

const excedido = () => new ErroAplicacao('Demasiadas tentativas. Aguarde um momento e tente novamente.', 429);

/**
 * Limitador partilhado por todas as instâncias: o contador vive na base de dados e é incrementado num só passo.
 * Se a base de dados falhar, o erro propaga-se (o pedido não passa sem ser contado).
 */
export async function limitar(chave: string, maximo: number, janelaMs: number) {
  const agora = new Date();
  const ate = new Date(agora.getTime() + janelaMs);
  const [linha] = await bd.$queryRaw<{ contagem: number }[]>`
    INSERT INTO "Limite" ("chave", "contagem", "expiraEm") VALUES (${chave}, 1, ${ate})
    ON CONFLICT ("chave") DO UPDATE SET
      "contagem" = CASE WHEN "Limite"."expiraEm" < ${agora} THEN 1 ELSE "Limite"."contagem" + 1 END,
      "expiraEm" = CASE WHEN "Limite"."expiraEm" < ${agora} THEN ${ate} ELSE "Limite"."expiraEm" END
    RETURNING "contagem"`;
  if (linha.contagem > maximo) throw excedido();
}

/** Apaga contadores já expirados (tarefa agendada). */
export const limparLimites = () => bd.limite.deleteMany({ where: { expiraEm: { lt: new Date() } } });

const janelas = new Map<string, { n: number; ate: number }>();

/** Versão em memória, só para rotas sem risco (ex.: métricas), onde não compensa ir à base de dados. */
export function limitarEmMemoria(chave: string, maximo: number, janelaMs: number) {
  const agora = Date.now();
  const actual = janelas.get(chave);
  if (!actual || actual.ate < agora) {
    janelas.set(chave, { n: 1, ate: agora + janelaMs });
    return;
  }
  if (++actual.n > maximo) throw excedido();
}
