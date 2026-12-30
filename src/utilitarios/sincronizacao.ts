import type { ItemCarrinho } from '@/tipos';

export interface Preferencias { favoritos: string[]; carrinho: ItemCarrinho[] }

/** Junta o que o visitante fez sem sessão com o que já estava na conta. */
export function juntar(local: Preferencias, conta: Preferencias): Preferencias {
  const carrinho = new Map(conta.carrinho.map((i) => [`${i.eventoId}|${i.tipoId}`, i]));
  for (const i of local.carrinho) {
    const chave = `${i.eventoId}|${i.tipoId}`;
    const outro = carrinho.get(chave);
    // Não se somam quantidades: é quase sempre a mesma intenção de compra feita duas vezes.
    carrinho.set(chave, outro ? { ...i, quantidade: Math.max(i.quantidade, outro.quantidade) } : i);
  }
  return { favoritos: [...new Set([...conta.favoritos, ...local.favoritos])], carrinho: [...carrinho.values()] };
}
