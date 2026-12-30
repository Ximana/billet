import type { Metadata } from 'next';
import Link from 'next/link';
import { exigirSessaoPagina } from '@/servidor/autenticacao/sessao';
import { listarEventosGeridos } from '@/servidor/servicos/eventos';
import { formatarKz, formatarPeriodoCurto } from '@/utilitarios/formatar';
import { resumoVendas } from '@/utilitarios/eventos';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Gerir eventos') };
}

const ESTADOS = { PENDENTE: 'Aguarda aprovação', PUBLICADO: 'Publicado', RECUSADO: 'Recusado', ARQUIVADO: 'Arquivado', CANCELADO: 'Cancelado' } as const;

export default async function PaginaGerirEventos({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const utilizador = await exigirSessaoPagina('/vender/gerir');
  const eventos = await listarEventosGeridos(utilizador.id);
  return (
    <section className="contentor contentor--gestao">
      <h1 className="titulo-pilula">{t('OS MEUS EVENTOS')}</h1>
      {eventos.length === 0 ? (
        <p className="vazio">{t('Ainda não criou eventos.')}{' '}<Link href="/vender/criar">{t('Criar evento')}</Link></p>
      ) : (
        <ul className="gerir-lista">
          {eventos.map((e) => (
            <li key={e.id}>
              <Link href={`/vender/gerir/${e.id}`}>
                <strong>{e.titulo}</strong>
                <span>{t(e.local)} · {formatarPeriodoCurto(e.dataInicio, e.dataFim, idioma)} · {t(ESTADOS[e.estado])}</span>
                <span>{t('Total vendido: {valor}', { valor: formatarKz(resumoVendas(e).totalVendido, idioma) })}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
