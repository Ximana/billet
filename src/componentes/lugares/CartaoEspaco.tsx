'use client';

import Link from 'next/link';
import type { Espaco } from '@/tipos';
import { ImagemCloudinary } from '@/componentes/ui/ImagemCloudinary';
import { IconePino } from '@/componentes/ui/Icones';
import { formatarKz } from '@/utilitarios/formatar';
import { useIdioma, useT } from '@/i18n/cliente';

export function CartaoEspaco({ espaco: e, prioridade = false, href }: { espaco: Espaco; prioridade?: boolean; href?: string }) {
  const idioma = useIdioma(); const t = useT();
  return (
    <article className="lugar-cartao">
      <div className="lugar-cartao__imagem">
        {e.imagens[0] && <ImagemCloudinary src={e.imagens[0]} alt={t('Foto de {nome}', { nome: e.nome })} fill sizes="(max-width: 600px) 90vw, (max-width: 1100px) 45vw, 300px" priority={prioridade} quality={75} proporcao="4:3" />}
        <span className="lugar-cartao__tipo">{t(e.tipo)}</span>
      </div>
      <h3><Link href={href ?? `/lugares/${e.id}`} className="cartao-evento__ligacao">{e.nome}</Link></h3>
      <p><IconePino width={13} height={13} /> {e.cidade}, {e.provincia}</p>
      <p>{t('Até {valor} pessoas ·', { valor: e.capacidade.toLocaleString(idioma === 'en' ? 'en-GB' : idioma) })}{' '}{e.preco ? t('desde {valor}/dia', { valor: formatarKz(e.preco, idioma) }) : t('preço sob consulta')}</p>
    </article>
  );
}
