export interface CredenciaisCloudinary { cloud_name: string; api_key: string; api_secret: string }

/**
 * Lê as credenciais do Cloudinary: `CLOUDINARY_URL` (cloudinary://chave:segredo@nome) ou as três variáveis separadas.
 * Devolve `null` quando não estão configuradas (desenvolvimento e testes usam o disco).
 */
export function credenciaisCloudinary(): CredenciaisCloudinary | null {
  const url = process.env.CLOUDINARY_URL;
  if (url) {
    try {
      const u = new URL(url);
      if (u.username && u.password && u.hostname) {
        return { cloud_name: u.hostname, api_key: decodeURIComponent(u.username), api_secret: decodeURIComponent(u.password) };
      }
    } catch {
      /* URL inválido: tenta as variáveis separadas */
    }
  }
  const { CLOUDINARY_CLOUD_NAME: cloud_name, CLOUDINARY_API_KEY: api_key, CLOUDINARY_API_SECRET: api_secret } = process.env;
  return cloud_name && api_key && api_secret ? { cloud_name, api_key, api_secret } : null;
}

export const cloudinaryConfigurado = (): boolean => credenciaisCloudinary() !== null;

/** Pasta no Cloudinary onde ficam os ficheiros dos eventos. */
export const pastaCloudinary = (): string => process.env.CLOUDINARY_PASTA || 'billet/eventos';
