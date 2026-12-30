import type { Metadata } from 'next';
import Link from 'next/link';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { acompanhamento, verificarProntidao } from '@/servidor/servicos/lancamento';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Lançamento') };
}

const ROTULOS = { ok: 'Pronto', aviso: 'Atenção', falha: 'Em falta' } as const;

export default async function PaginaLancamento({ params }: { params: Promise<{ idioma: string }> }) {
  const t = tradutor((await params).idioma);
  await exigirAdminPagina('/administracao/lancamento');
  const [verificacoes, indicadores] = await Promise.all([verificarProntidao(), acompanhamento()]);
  const emFalta = verificacoes.filter((v) => v.estado === 'falha').length;

  return (
    <>
      <h2 className="admin__subtitulo">{t('Acompanhamento')}</h2>
      <ul className="admin__lista">
        {indicadores.map((i) => (
          <li key={i.titulo} className="admin__item">
            <p><strong>{i.valor}</strong> · {t(i.titulo)}{i.atencao && <> — {t('Atenção')}</>}</p>
            {i.atencao && i.ligacao && <Link href={i.ligacao}>{t('Ver')}</Link>}
          </li>
        ))}
      </ul>

      <h2 className="admin__subtitulo">{t('Prontidão para publicar')}</h2>
      <p>{emFalta === 0 ? t('Nada em falta nas verificações automáticas.') : t('{n} verificações em falta.', { n: emFalta })}</p>
      <ul className="admin__lista">
        {verificacoes.map((v) => (
          <li key={v.titulo} className="admin__item">
            <h2>{t(ROTULOS[v.estado])} · {t(v.titulo)}</h2>
            <p>{t(v.detalhe)}</p>
          </li>
        ))}
      </ul>
      <p>{t('A compra real, os telemóveis e o evento piloto têm de ser verificados à mão.')}</p>
    </>
  );
}
