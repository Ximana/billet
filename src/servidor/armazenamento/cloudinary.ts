import { randomUUID } from 'node:crypto';
import { v2 as cloudinary, type UploadApiOptions, type UploadApiResponse } from 'cloudinary';
import { descreverUrlCloudinary } from '@/utilitarios/imagem';
import { credenciaisCloudinary, pastaCloudinary } from './configuracao';
import type { FicheiroPreparado } from './processar';

let configurado = false;
function configurar() {
  if (configurado) return;
  const credenciais = credenciaisCloudinary();
  if (!credenciais) throw new Error('Cloudinary não configurado: defina CLOUDINARY_URL (ou CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY e CLOUDINARY_API_SECRET).');
  cloudinary.config({ ...credenciais, secure: true });
  configurado = true;
}

/** Falhas transitórias (rede, 5xx, 429) merecem nova tentativa; erros do pedido (4xx) não. */
function transitorio(erro: unknown): boolean {
  const codigo = (erro as { http_code?: number } | null)?.http_code;
  return codigo === undefined || codigo === 429 || codigo >= 500;
}

async function comRepeticao<T>(operacao: () => Promise<T>, tentativas = 3): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await operacao();
    } catch (erro) {
      if (i >= tentativas || !transitorio(erro)) throw erro;
      await new Promise((r) => setTimeout(r, 300 * 2 ** (i - 1))); // 300 ms, 600 ms…
    }
  }
}

function enviar(dados: Buffer, opcoes: UploadApiOptions): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const fluxo = cloudinary.uploader.upload_stream(opcoes, (erro, resultado) => {
      if (erro || !resultado) reject(erro ?? new Error('O Cloudinary não devolveu resultado.'));
      else resolve(resultado);
    });
    fluxo.end(dados);
  });
}

/** Envia o ficheiro para o Cloudinary e devolve o URL seguro (HTTPS) para guardar na base de dados. */
export async function guardarNoCloudinary(f: FicheiroPreparado): Promise<string> {
  configurar();
  const opcoes: UploadApiOptions = {
    resource_type: f.tipo === 'video' ? 'video' : 'image',
    folder: pastaCloudinary(),
    public_id: randomUUID(), // nome único e imprevisível: o conteúdo nunca muda, por isso a cache pode ser eterna
    use_filename: false,
    unique_filename: false,
    overwrite: false,
    tags: ['billet'],
    timeout: f.tipo === 'video' ? 180_000 : 60_000,
  };
  const resultado = await comRepeticao(() => enviar(f.dados, opcoes));
  return resultado.secure_url;
}

/** Apaga um ficheiro do Cloudinary (e invalida a CDN). Ignora URLs que não sejam do Cloudinary. */
export async function apagarDoCloudinary(url: string): Promise<void> {
  const recurso = descreverUrlCloudinary(url);
  if (!recurso) return;
  configurar();
  await comRepeticao(() => cloudinary.uploader.destroy(recurso.id, { resource_type: recurso.tipo, invalidate: true }));
}
