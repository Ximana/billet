import { ligacaoWhatsApp } from './formatar';

export interface BilheteResumo { codigo: string; evento: string; tipo: string }

/** Mensagem pronta para enviar por WhatsApp: cada bilhete tem uma ligação que mostra o código QR. */
export function mensagemBilhetes(origem: string, bilhetes: BilheteResumo[]): string {
  const linhas = bilhetes.map((b) => `• ${b.evento} — ${b.tipo}\n${origem}/bilhete/${b.codigo}`);
  return `🎟️ Os seus ingressos Billet\n\n${linhas.join('\n\n')}\n\nApresente o código QR à entrada. Cada ingresso só pode ser usado uma vez.`;
}

export const ligacaoWhatsAppBilhetes = (origem: string, bilhetes: BilheteResumo[], telemovel?: string | null) =>
  ligacaoWhatsApp(mensagemBilhetes(origem, bilhetes), telemovel);
