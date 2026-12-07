/** Captura o erro lançado por uma função síncrona (undefined se não lançar). */
export function erroDe(fn: () => unknown): (Error & { estado?: number }) | undefined {
  try {
    fn();
  } catch (e) {
    return e as Error & { estado?: number };
  }
  return undefined;
}

/** Captura o erro de uma promessa rejeitada (falha o teste se não rejeitar). */
export async function erroDeAsync(promessa: Promise<unknown>): Promise<Error & { estado?: number }> {
  try {
    await promessa;
  } catch (e) {
    return e as Error & { estado?: number };
  }
  throw new Error('Esperava-se que a operação falhasse, mas terminou com sucesso.');
}
