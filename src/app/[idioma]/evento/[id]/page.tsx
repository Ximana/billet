import type { Metadata } from 'next';
import { seo } from '@/utilitarios/seo';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CartazEvento } from '@/componentes/eventos/CartazEvento';
import { CompraIngressos } from '@/componentes/eventos/CompraIngressos';
import { eventoEmCache } from '@/servidor/cache/consultas';
import { formatarKz, formatarPeriodoExtenso } from '@/utilitarios/formatar';
import { intervaloPrecos } from '@/utilitarios/eventos';
import { tradutor } from '@/i18n/traduzir';

type Parametros = { params: Promise<{ idioma: string; id: string }> };

/**
 * ISR sob pedido: a primeira visita gera a página, as seguintes vêm de cache (60 s) e ela é regenerada
 * logo que há uma venda, reserva ou alteração do evento (ver `invalidarEvento`).
 */
export const revalidate = 60;
export const generateStaticParams = async () => [];

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const { idioma, id } = await params;
  const evento = await eventoEmCache(id); // partilhado com a página (mesma leitura, uma só ida à cache)
  return evento
    ? seo(idioma, `/evento/${id}`, { titulo: evento.titulo, descricao: evento.descricao, imagem: evento.imagem })
    : { title: tradutor(idioma)('Evento') };
}

export default async function PaginaEvento({ params }: Parametros) {
  const { idioma } = await params; const t = tradutor(idioma);
  const { id } = await params;
  const evento = await eventoEmCache(id);
  if (!evento) notFound();

  const { minimo, maximo } = intervaloPrecos(evento);

  return (
    <section className="contentor evento">
      <h1 className="so-leitores">{evento.titulo}</h1>
      <div className="evento__cartaz">
        <CartazEvento evento={evento} grande prioridade tamanhos="(max-width: 860px) 90vw, 340px" />
        <p>{evento.descricao}</p>
      </div>

      <div className="evento__bloco">
        <h2>{t('Detalhes')}</h2>
        <dl>
          {evento.sessoes.length > 1 ? (
            <>
              <dt>{t('Sessões:')}</dt>
              <dd>
                <ol className="sessoes-lista">
                  {evento.sessoes.map((s, i) => (
                    <li key={`${s.data}-${s.horaInicio}-${i}`}>
                      <strong>{formatarPeriodoExtenso(s.data, undefined, idioma)}</strong>
                      <span>{s.horaInicio.replace(':', 'h')} - {s.horaFim.replace(':', 'h')}</span>
                      <span>{t(s.local)}</span>
                      <span className="sessoes-lista__tipo"><Link href={`/categorias/${s.categoria}`}>{t(s.categoriaNome)}</Link> · {t(s.formato)}</span>
                    </li>
                  ))}
                </ol>
              </dd>
            </>
          ) : (
            <>
              <dt>{t('Data:')}</dt><dd>{formatarPeriodoExtenso(evento.dataInicio, evento.dataFim, idioma)}</dd>
              <dt>{t('Horário:')}</dt><dd>{t(evento.horario)}</dd>
            </>
          )}
          <dt>{t('Preço:')}</dt><dd>{minimo === maximo ? formatarKz(minimo, idioma) : `${formatarKz(minimo, idioma)} - ${formatarKz(maximo, idioma)}`}</dd>
          {evento.sessoes.length <= 1 && (
            <>
              <dt>{t('Categoria:')}</dt><dd><Link href={`/categorias/${evento.categoria}`}>{t(evento.categoriaNome)}</Link></dd>
              <dt>{t('Formato:')}</dt><dd>{t(evento.formato)}</dd>
            </>
          )}
        </dl>
      </div>

      <div className="evento__bloco">
        <h2>{t('Organizador')}</h2>
        <dl>
          <dt>{t('Nome:')}</dt><dd>{evento.organizador.nome}</dd>
          <dt>{t('Email:')}</dt><dd><a href={`mailto:${evento.organizador.email}`}>{evento.organizador.email}</a></dd>
          <dt>{t('Contacto:')}</dt><dd>{evento.organizador.contacto}</dd>
        </dl>
        <h2>{t('Local')}</h2>
        <p>{evento.sessoes.length > 1 && new Set(evento.sessoes.map((s) => s.local)).size > 1 ? t('Varia conforme a sessão (ver Sessões).') : t(evento.local)}</p>
      </div>

      <CompraIngressos evento={evento} />
    </section>
  );
}
