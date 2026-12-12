import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CartazEvento } from '@/componentes/eventos/CartazEvento';
import { CompraIngressos } from '@/componentes/eventos/CompraIngressos';
import { eventoEmCache } from '@/servidor/cache/consultas';
import { formatarKz, formatarPeriodoExtenso } from '@/utilitarios/formatar';
import { intervaloPrecos } from '@/utilitarios/eventos';

type Parametros = { params: Promise<{ id: string }> };

/**
 * ISR sob pedido: a primeira visita gera a página, as seguintes vêm de cache (60 s) e ela é regenerada
 * logo que há uma venda, reserva ou alteração do evento (ver `invalidarEvento`).
 */
export const revalidate = 60;
export const generateStaticParams = async () => [];

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const { id } = await params;
  const evento = await eventoEmCache(id); // partilhado com a página (mesma leitura, uma só ida à cache)
  return { title: evento?.titulo ?? 'Evento', description: evento?.descricao.slice(0, 160) };
}

export default async function PaginaEvento({ params }: Parametros) {
  const { id } = await params;
  const evento = await eventoEmCache(id);
  if (!evento) notFound();

  const { minimo, maximo } = intervaloPrecos(evento);

  return (
    <section className="contentor evento">
      <div className="evento__cartaz">
        <CartazEvento evento={evento} grande prioridade tamanhos="(max-width: 860px) 90vw, 340px" />
        <p>{evento.descricao}</p>
      </div>

      <div className="evento__bloco">
        <h2>Detalhes</h2>
        <dl>
          {evento.sessoes.length > 1 ? (
            <>
              <dt>Sessões:</dt>
              <dd>
                <ol className="sessoes-lista">
                  {evento.sessoes.map((s, i) => (
                    <li key={`${s.data}-${s.horaInicio}-${i}`}>
                      <strong>{formatarPeriodoExtenso(s.data)}</strong>
                      <span>{s.horaInicio.replace(':', 'h')} - {s.horaFim.replace(':', 'h')}</span>
                      <span>{s.local}</span>
                      <span className="sessoes-lista__tipo"><Link href={`/categorias/${s.categoria}`}>{s.categoriaNome}</Link> · {s.formato}</span>
                    </li>
                  ))}
                </ol>
              </dd>
            </>
          ) : (
            <>
              <dt>Data:</dt><dd>{formatarPeriodoExtenso(evento.dataInicio, evento.dataFim)}</dd>
              <dt>Horário:</dt><dd>{evento.horario}</dd>
            </>
          )}
          <dt>Preço:</dt><dd>{minimo === maximo ? formatarKz(minimo) : `${formatarKz(minimo)} - ${formatarKz(maximo)}`}</dd>
          {evento.sessoes.length <= 1 && (
            <>
              <dt>Categoria:</dt><dd><Link href={`/categorias/${evento.categoria}`}>{evento.categoriaNome}</Link></dd>
              <dt>Formato:</dt><dd>{evento.formato}</dd>
            </>
          )}
        </dl>
      </div>

      <div className="evento__bloco">
        <h2>Organizador</h2>
        <dl>
          <dt>Nome:</dt><dd>{evento.organizador.nome}</dd>
          <dt>Email:</dt><dd><a href={`mailto:${evento.organizador.email}`}>{evento.organizador.email}</a></dd>
          <dt>Contacto:</dt><dd>{evento.organizador.contacto}</dd>
        </dl>
        <h2>Local</h2>
        <p>{evento.sessoes.length > 1 && new Set(evento.sessoes.map((s) => s.local)).size > 1 ? 'Varia conforme a sessão (ver Sessões).' : evento.local}</p>
      </div>

      <CompraIngressos evento={evento} />
    </section>
  );
}
