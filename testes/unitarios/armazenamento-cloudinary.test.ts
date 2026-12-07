import { beforeEach, describe, expect, it, vi } from 'vitest';
import { imagemPng } from '../ajuda/ficheiros';

const enviar = vi.fn();
const destruir = vi.fn(async (..._args: unknown[]) => ({ result: 'ok' }));

vi.mock('cloudinary', () => ({
  v2: {
    config: vi.fn(),
    uploader: {
      upload_stream: (opcoes: Record<string, unknown>, cb: (e: unknown, r?: unknown) => void) => ({
        end: () => {
          try { cb(null, enviar(opcoes)); } catch (e) { cb(e); }
        },
      }),
      destroy: (...a: unknown[]) => destruir(...a),
    },
  },
}));

const resposta = (id: string) => ({ secure_url: `https://res.cloudinary.com/demo/image/upload/v1/${id}.webp`, public_id: id });

beforeEach(() => {
  vi.resetModules();
  enviar.mockReset();
  destruir.mockClear();
  vi.stubEnv('CLOUDINARY_URL', 'cloudinary://chave:segredo@demo');
});

describe('armazenamento com Cloudinary', () => {
  it('envia a imagem (WebP) para a pasta configurada e devolve o URL HTTPS', async () => {
    enviar.mockImplementation((o: { public_id: string; folder: string }) => resposta(`${o.folder}/${o.public_id}`));
    const { guardarFicheiro } = await import('@/servidor/armazenamento');
    const url = await guardarFicheiro(imagemPng());
    expect(url).toMatch(/^https:\/\/res\.cloudinary\.com\/demo\/image\/upload\/v1\/billet\/eventos\/[0-9a-f-]{36}\.webp$/);
    expect(enviar).toHaveBeenCalledWith(expect.objectContaining({ resource_type: 'image', folder: 'billet/eventos', overwrite: false }));
  });

  it('repete falhas transitórias mas não erros do pedido (4xx)', async () => {
    enviar.mockImplementationOnce(() => { throw { http_code: 503 }; }).mockImplementation(() => resposta('a/b'));
    const { guardarFicheiro } = await import('@/servidor/armazenamento');
    await expect(guardarFicheiro(imagemPng())).resolves.toContain('cloudinary.com');
    expect(enviar).toHaveBeenCalledTimes(2);

    enviar.mockReset().mockImplementation(() => { throw { http_code: 400 }; });
    await expect(guardarFicheiro(imagemPng())).rejects.toBeDefined();
    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it('se um envio falhar, apaga os que já tinham sido enviados', async () => {
    let n = 0;
    enviar.mockImplementation(() => { if (++n === 2) throw { http_code: 400 }; return resposta(`ok${n}`); });
    const { guardarFicheiros } = await import('@/servidor/armazenamento');
    await expect(guardarFicheiros([imagemPng('a.png'), imagemPng('b.png')])).rejects.toBeDefined();
    expect(destruir).toHaveBeenCalledTimes(1);
    expect(destruir).toHaveBeenCalledWith('ok1', { resource_type: 'image', invalidate: true });
  });
});
