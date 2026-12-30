import { tradutor } from '@/i18n/traduzir';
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
  idioma: string;
}

/** Componente de servidor assíncrono: a página mostra o resto imediatamente e esta parte chega por streaming. */
export async function ResultadosEventos({ categoria, termo, pagina, caminho, vazio, destaque, futuros, idioma }: Props) {
  const t = tradutor(idioma);
  const r = await resumosEmCache({ categoria, termo, pagina, destaque, futuros });
  return (
    <>
      {termo && <p className="migalhas">{r.total} {r.total === 1 ? t('resultado') : t('resultados')}</p>}
      <ListaEventos eventos={r.itens} vazio={vazio} titulo={t('Eventos')} />
      <Paginacao pagina={r.pagina} paginas={r.paginas} caminho={caminho} params={{ q: termo }} />
    </>
  );
}
