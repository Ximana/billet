'use client';

import Image, { type ImageLoaderProps, type ImageProps } from 'next/image';
import { eUrlCloudinary, urlOtimizado } from '@/utilitarios/imagem';

type Props = Omit<ImageProps, 'loader' | 'src'> & {
  src: string;
  /** Proporção do recorte, ex.: `3:4` (o Cloudinary recorta no conteúdo e só envia os píxeis visíveis). */
  proporcao?: string;
};

/**
 * `next/image` com carregador próprio: URLs do Cloudinary são otimizados pela CDN (AVIF/WebP, largura certa, recorte),
 * sem passar pelo servidor da aplicação. Ficheiros antigos (`/api/ficheiros/…`) e de `public/` continuam a usar
 * o otimizador do Next.
 */
export function ImagemCloudinary({ src, proporcao, ...resto }: Props) {
  const loader = ({ src: origem, width, quality }: ImageLoaderProps) =>
    eUrlCloudinary(origem)
      ? urlOtimizado(origem, { largura: width, proporcao })
      : `/_next/image?url=${encodeURIComponent(origem)}&w=${width}&q=${quality ?? 75}`;
  return <Image src={src} loader={loader} {...resto} />;
}
