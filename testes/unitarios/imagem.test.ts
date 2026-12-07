import { describe, expect, it } from 'vitest';
import { descreverUrlCloudinary, eUrlCloudinary, urlOtimizado } from '@/utilitarios/imagem';

const URL_IMG = 'https://res.cloudinary.com/demo/image/upload/v1700000000/billet/eventos/abc-123.webp';

describe('urlOtimizado', () => {
  it('insere formato e qualidade automáticos, largura e remove a extensão', () => {
    expect(urlOtimizado(URL_IMG, { largura: 640 }))
      .toBe('https://res.cloudinary.com/demo/image/upload/c_limit,w_640,f_auto,q_auto/v1700000000/billet/eventos/abc-123');
  });

  it('com proporção recorta no conteúdo sem ampliar', () => {
    const u = urlOtimizado(URL_IMG, { largura: 400, proporcao: '3:4' });
    expect(u).toContain('/upload/c_lfill,ar_3:4,w_400,g_auto,f_auto,q_auto/');
  });

  it('não mexe em URLs que não são do Cloudinary', () => {
    expect(urlOtimizado('/api/ficheiros/x.webp', { largura: 300 })).toBe('/api/ficheiros/x.webp');
    expect(urlOtimizado('https://exemplo.com/image/upload/a.jpg', { largura: 300 })).toBe('https://exemplo.com/image/upload/a.jpg');
  });
});

describe('Cloudinary: identificação de URLs', () => {
  it('reconhece URLs de imagem e vídeo', () => {
    expect(eUrlCloudinary(URL_IMG)).toBe(true);
    expect(eUrlCloudinary('https://res.cloudinary.com/demo/video/upload/v1/a/b.mp4')).toBe(true);
    expect(eUrlCloudinary('/api/ficheiros/x.webp')).toBe(false);
  });

  it('extrai o identificador público e o tipo (sem versão nem extensão)', () => {
    expect(descreverUrlCloudinary(URL_IMG)).toEqual({ id: 'billet/eventos/abc-123', tipo: 'image' });
    expect(descreverUrlCloudinary('https://res.cloudinary.com/demo/video/upload/v2/pasta/v.mp4')).toEqual({ id: 'pasta/v', tipo: 'video' });
    expect(descreverUrlCloudinary('/api/ficheiros/x.webp')).toBeNull();
  });
});
