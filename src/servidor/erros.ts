export class ErroAplicacao extends Error {
  constructor(mensagem: string, public estado = 400, public campos?: Record<string, string>) {
    super(mensagem);
  }
}

export const naoAutenticado = () => new ErroAplicacao('Inicie sessão para continuar.', 401);
export const proibido = (m = 'Não tem permissão para esta operação.') => new ErroAplicacao(m, 403);
export const naoEncontrado = (m = 'Recurso não encontrado.') => new ErroAplicacao(m, 404);
export const conflito = (m: string) => new ErroAplicacao(m, 409);
