import { ligacaoWhatsApp } from './formatar';
import { traduzir } from '@/i18n/traduzir';
import { paraIdioma } from '@/i18n/config';

export interface BilheteResumo { codigo: string; evento: string; tipo: string }

/** Mensagem pronta para enviar por WhatsApp: cada bilhete tem uma ligação que mostra o código QR. */
export function mensagemBilhetes(origem: string, bilhetes: BilheteResumo[], idioma = 'pt-AO'): string {
  const t = (s: string) => traduzir(paraIdioma(idioma), s);
  const linhas = bilhetes.map((b) => `• ${b.evento} — ${b.tipo}\n${origem}/bilhete/${b.codigo}`);
  return `🎟️ ${t('Os seus ingressos Billet')}\n\n${linhas.join('\n\n')}\n\n${t('Apresente o código QR à entrada. Cada ingresso só pode ser usado uma vez.')}`;
}

export const ligacaoWhatsAppBilhetes = (origem: string, bilhetes: BilheteResumo[], telemovel?: string | null, idioma?: string) =>
  ligacaoWhatsApp(mensagemBilhetes(origem, bilhetes, idioma), telemovel);
