import type { ItemCarrinho } from '@/tipos';

/** Junta itens ao carrinho sem passar o limite por compra de cada tipo de ingresso. */
export function somarAoCarrinho(actuais: ItemCarrinho[], novos: ItemCarrinho[]): ItemCarrinho[] {
  const copia = actuais.map((i) => ({ ...i }));
  for (const novo of novos) {
    const existente = copia.find((i) => i.eventoId === novo.eventoId && i.tipoId === novo.tipoId);
    if (existente) {
      existente.limite = novo.limite;
      existente.quantidade = Math.min(existente.quantidade + novo.quantidade, novo.limite ?? 10);
    } else copia.push({ ...novo });
  }
  return copia;
}
