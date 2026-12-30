import type { Instrumentation } from 'next';

/** Erros ao desenhar páginas (os das rotas /api são apanhados em `manipulador`). */
export const onRequestError: Instrumentation.onRequestError = async (erro, pedido) => {
  // A condição tem de envolver o import: é assim que o Next o deixa fora da versão «edge».
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { alertar } = await import('./servidor/alertas');
    await alertar(pedido.path.split('?')[0], erro);
  }
};
