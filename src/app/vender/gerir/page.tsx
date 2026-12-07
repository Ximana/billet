import type { Metadata } from 'next';
import Link from 'next/link';
import { exigirSessaoPagina } from '@/servidor/autenticacao/sessao';
import { listarEventosGeridos } from '@/servidor/servicos/eventos';
import { formatarKz, formatarPeriodoCurto } from '@/utilitarios/formatar';
import { resumoVendas } from '@/utilitarios/eventos';

export const metadata: Metadata = { title: 'Gerir eventos' };

const ESTADOS = { PENDENTE: 'Aguarda aprovação', PUBLICADO: 'Publicado', RECUSADO: 'Recusado', ARQUIVADO: 'Arquivado' } as const;

export default async function PaginaGerirEventos() {
  const utilizador = await exigirSessaoPagina('/vender/gerir');
  const eventos = await listarEventosGeridos(utilizador.id);
  return (
    <section className="contentor contentor--gestao">
      <h1 className="titulo-pilula">OS MEUS EVENTOS</h1>
      {eventos.length === 0 ? (
        <p className="vazio">Ainda não criou eventos. <Link href="/vender/criar">Criar evento</Link></p>
      ) : (
        <ul className="gerir-lista">
          {eventos.map((e) => (
            <li key={e.id}>
              <Link href={`/vender/gerir/${e.id}`}>
                <strong>{e.titulo}</strong>
                <span>{e.local} · {formatarPeriodoCurto(e.dataInicio, e.dataFim)} · {ESTADOS[e.estado]}</span>
                <span>Total vendido: {formatarKz(resumoVendas(e).totalVendido)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
