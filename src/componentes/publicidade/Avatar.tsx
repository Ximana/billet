'use client';

import { ImagemCloudinary } from '@/componentes/ui/ImagemCloudinary';
import { useT } from '@/i18n/cliente';

/** Foto redonda do influenciador, ou as iniciais quando não há foto. */
export function Avatar({ nome, foto, tamanho = 56 }: { nome: string; foto?: string; tamanho?: number }) {
  const t = useT();
  const iniciais = nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('');
  return (
    <span className="pub-avatar" style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.36 }} aria-hidden={!foto}>
      {foto ? <ImagemCloudinary src={foto} alt={t('Foto de {nome}', { nome })} fill sizes={`${tamanho}px`} quality={70} proporcao="1:1" /> : iniciais}
    </span>
  );
}
