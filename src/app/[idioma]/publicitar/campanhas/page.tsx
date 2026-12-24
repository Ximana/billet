import type { Metadata } from 'next';
import Link from 'next/link';
import { exigirVerificadoPagina } from '@/servidor/autenticacao/sessao';
import { listarMinhasCampanhas } from '@/servidor/servicos/campanhas';
import { formatarKz, formatarPeriodoCurto } from '@/utilitarios/formatar';
import { ROTULO_CAMPANHA } from '@/utilitarios/publicidade';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('As minhas campanhas') };
}
export const dynamic = 'force-dynamic';

export default async function PaginaMinhasCampanhas({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const u = await exigirVerificadoPagina('/publicitar/campanhas');
  const campanhas = await listarMinhasCampanhas(u.id);
  return (
    <section className="contentor pub">
      <h1 className="titulo-pilula">{t('AS MINHAS CAMPANHAS')}</h1>
      {campanhas.length === 0 ? (
        <p className="vazio">{t('Ainda não criou campanhas.')}{' '}<Link href="/publicitar/criar">{t('Criar campanha')}</Link></p>
      ) : (
        <ul className="gerir-lista">
          {campanhas.map((c) => (
            <li key={c.id}>
              <Link href={`/publicitar/campanhas/${c.id}`}>
                <strong>{c.titulo}</strong>
                <span>{t(c.local)} · {formatarPeriodoCurto(c.dataInicio, c.dataFim, idioma)} · {t(ROTULO_CAMPANHA[c.estado])}</span>
                <span>{t('Pacote {valor} · {length} influenciador', { valor: formatarKz(c.preco, idioma), length: c.propostas.length })}{c.propostas.length === 1 ? '' : 'es'}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p><Link href="/publicitar/criar" className="botao botao--verde botao--pequeno">{t('Nova campanha')}</Link></p>
    </section>
  );
}
