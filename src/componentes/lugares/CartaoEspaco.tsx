import Link from 'next/link';
import type { Espaco } from '@/tipos';
import { ImagemCloudinary } from '@/componentes/ui/ImagemCloudinary';
import { IconePino } from '@/componentes/ui/Icones';
import { formatarKz } from '@/utilitarios/formatar';

export function CartaoEspaco({ espaco: e, prioridade = false, href }: { espaco: Espaco; prioridade?: boolean; href?: string }) {
  return (
    <article className="lugar-cartao">
      <div className="lugar-cartao__imagem">
        {e.imagens[0] && <ImagemCloudinary src={e.imagens[0]} alt={`Foto de ${e.nome}`} fill sizes="(max-width: 600px) 90vw, (max-width: 1100px) 45vw, 300px" priority={prioridade} quality={75} proporcao="4:3" />}
        <span className="lugar-cartao__tipo">{e.tipo}</span>
      </div>
      <h3><Link href={href ?? `/lugares/${e.id}`} className="cartao-evento__ligacao">{e.nome}</Link></h3>
      <p><IconePino width={13} height={13} /> {e.cidade}, {e.provincia}</p>
      <p>Até {e.capacidade.toLocaleString('pt-AO')} pessoas · {e.preco ? `desde ${formatarKz(e.preco)}/dia` : 'preço sob consulta'}</p>
    </article>
  );
}
