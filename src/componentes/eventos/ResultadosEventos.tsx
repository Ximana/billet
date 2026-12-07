import { resumosEmCache } from '@/servidor/cache/consultas';
import { Paginacao } from '@/componentes/ui/Paginacao';
import { ListaEventos } from './ListaEventos';

interface Props {
  categoria?: string;
  destaque?: boolean;
  futuros?: boolean;
  termo?: string;
  pagina: number;
  caminho: string;
  vazio: string;
}

/** Componente de servidor assíncrono: a página mostra o resto imediatamente e esta parte chega por streaming. */
export async function ResultadosEventos({ categoria, termo, pagina, caminho, vazio, destaque, futuros }: Props) {
  const r = await resumosEmCache({ categoria, termo, pagina, destaque, futuros });
  return (
    <>
      {termo && <p className="migalhas">{r.total} {r.total === 1 ? 'resultado' : 'resultados'}</p>}
      <ListaEventos eventos={r.itens} vazio={vazio} />
      <Paginacao pagina={r.pagina} paginas={r.paginas} caminho={caminho} params={{ q: termo }} />
    </>
  );
}
