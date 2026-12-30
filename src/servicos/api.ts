export class ErroApi extends Error {
  constructor(mensagem: string, public estado: number, public campos?: Record<string, string>) {
    super(mensagem);
  }
}

interface Opcoes {
  metodo?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Objecto (enviado como JSON) ou FormData (multipart). */
  corpo?: unknown;
}

/** Chamada à API interna a partir do navegador. Lança `ErroApi` com a mensagem do servidor. */
export async function pedirApi<T>(url: string, { metodo = 'GET', corpo }: Opcoes = {}): Promise<T> {
  const ehForm = typeof FormData !== 'undefined' && corpo instanceof FormData;
  let resposta: Response;
  try {
    resposta = await fetch(url, {
      method: metodo,
      credentials: 'same-origin',
      headers: corpo !== undefined && !ehForm ? { 'Content-Type': 'application/json' } : undefined,
      body: corpo === undefined ? undefined : ehForm ? (corpo as FormData) : JSON.stringify(corpo),
    });
  } catch {
    throw new ErroApi('Sem ligação ao servidor. Verifique a sua internet e tente novamente.', 0);
  }
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) throw new ErroApi(dados?.erro ?? 'Ocorreu um erro inesperado.', resposta.status, dados?.campos);
  return dados as T;
}

export const mensagemDeErro = (e: unknown) => (e instanceof Error ? e.message : 'Ocorreu um erro inesperado.');
