import 'server-only';
import { eUrlCloudinary } from '@/utilitarios/imagem';
import { cloudinaryConfigurado } from './configuracao';
import { apagarDoDisco, guardarNoDisco, lerDoDisco, NOME_VALIDO, PREFIXO_LOCAL } from './disco';
import { prepararFicheiro } from './processar';

export { NOME_VALIDO };

/**
 * Armazenamento de ficheiros carregados.
 *  - Com Cloudinary configurado (produção): os ficheiros vão para o Cloudinary e a base de dados guarda o URL HTTPS.
 *    Imagens e vídeos são entregues pela CDN, já otimizados (ver `src/utilitarios/imagem.ts`).
 *  - Sem Cloudinary (desenvolvimento e testes): ficheiros em disco, servidos por `/api/ficheiros/:nome`.
 *    Em produção isso é recusado, porque o disco da maioria das plataformas desaparece a cada implantação.
 */
function exigirDiscoPermitido() {
  if (process.env.NODE_ENV === 'production' && process.env.PERMITIR_ARMAZENAMENTO_LOCAL !== 'true') {
    throw new Error('Armazenamento de imagens não configurado: defina as variáveis CLOUDINARY_* (ver README, «Imagens e Cloudinary»).');
  }
}

/** Valida, prepara e guarda um ficheiro. Devolve o URL que fica na base de dados. */
export async function guardarFicheiro(ficheiro: File): Promise<string> {
  const preparado = await prepararFicheiro(ficheiro);
  if (cloudinaryConfigurado()) {
    const { guardarNoCloudinary } = await import('./cloudinary'); // o SDK só é carregado quando é preciso
    return guardarNoCloudinary(preparado);
  }
  exigirDiscoPermitido();
  return guardarNoDisco(preparado);
}

/**
 * Guarda vários ficheiros em paralelo, tudo ou nada: se algum falhar, apaga os que já tinham sido enviados
 * (evita ficheiros órfãos no Cloudinary) e repete o erro original.
 */
export async function guardarFicheiros(ficheiros: File[]): Promise<string[]> {
  const resultados = await Promise.allSettled(ficheiros.map(guardarFicheiro));
  const falha = resultados.find((r): r is PromiseRejectedResult => r.status === 'rejected');
  if (falha) {
    await apagarFicheiros(resultados.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])));
    throw falha.reason;
  }
  return resultados.map((r) => (r as PromiseFulfilledResult<string>).value);
}

/** Apaga ficheiros (Cloudinary ou disco). Nunca lança: é limpeza «o melhor possível» e não deve esconder o erro original. */
export async function apagarFicheiros(urls: string[]): Promise<void> {
  await Promise.allSettled(urls.map(async (url) => {
    if (url.startsWith(PREFIXO_LOCAL)) return apagarDoDisco(url);
    if (eUrlCloudinary(url) && cloudinaryConfigurado()) {
      const { apagarDoCloudinary } = await import('./cloudinary');
      return apagarDoCloudinary(url);
    }
  }));
}

/** Lê um ficheiro antigo do disco (para `/api/ficheiros/:nome`). Só aceita nomes gerados pela aplicação. */
export const lerFicheiro = lerDoDisco;
