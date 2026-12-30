import 'server-only';
import { enviarEmail, modelos } from './email';
import { limitar } from './limitador';

/** Emails, telefones e IBAN não seguem no alerta. */
export const ocultar = (texto: string) =>
  texto.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email]').replace(/AO06\d{21}/g, '[iban]').replace(/\b9\d{8}\b/g, '[telefone]');

/**
 * Avisa por email quando há um erro no servidor, se `ALERTAS_EMAIL` estiver definido.
 * No máximo um por hora para o mesmo erro e dez por dia, para não gastar a quota de envio. Nunca lança.
 */
export async function alertar(origem: string, erro: unknown): Promise<void> {
  const destino = process.env.ALERTAS_EMAIL;
  if (!destino) return;
  try {
    const e = erro instanceof Error ? erro : new Error(String(erro));
    const resumo = ocultar(`${e.name}: ${e.message}`).replace(/\s+/g, ' ').trim().slice(0, 300);
    await limitar(`alerta:${origem}:${e.name}:${resumo.slice(0, 80)}`, 1, 60 * 60_000);
    await limitar('alerta:total', 10, 24 * 60 * 60_000);
    await enviarEmail(destino, () => modelos.aviso({
      nome: 'equipa', assunto: `Billet: erro em ${origem}`, titulo: 'Erro no servidor',
      linhas: [`Onde: ${origem}`, resumo, 'Os detalhes estão nos registos da Vercel.'],
    }));
  } catch {
    /* limite atingido ou base de dados indisponível: o erro já está nos registos */
  }
}
