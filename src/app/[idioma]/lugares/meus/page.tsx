import type { Metadata } from 'next';
import Link from 'next/link';
import { AccoesMeuEspaco } from '@/componentes/lugares/AccoesMeuEspaco';
import { CartaoEspaco } from '@/componentes/lugares/CartaoEspaco';
import { exigirSessaoPagina } from '@/servidor/autenticacao/sessao';
import { listarMeusEspacos } from '@/servidor/servicos/espacos';
import { ROTULO_ESPACO } from '@/utilitarios/espacos';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Os meus espaços') };
}
export const dynamic = 'force-dynamic';

export default async function PaginaMeusEspacos({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const u = await exigirSessaoPagina('/lugares/meus');
  const espacos = await listarMeusEspacos(u.id);
  return (
    <section className="contentor">
      <h1 className="titulo-pilula">{t('OS MEUS ESPAÇOS')}</h1>
      <p><Link href="/lugares/cadastrar" className="botao botao--amarelo">{t('Cadastrar novo espaço')}</Link></p>
      {espacos.length === 0 ? <p className="vazio">{t('Ainda não cadastrou nenhum espaço.')}</p> : (
        <div className="grelha-eventos">
          {espacos.map((e) => (
            <div key={e.id} className="lugar-meu">
              <CartaoEspaco espaco={e} href={`/lugares/${e.id}`} />
              <p className={`lugar-meu__estado lugar-meu__estado--${e.estado.toLowerCase()}`}>{t(ROTULO_ESPACO[e.estado])}{e.estado === 'RECUSADO' && e.motivoRecusa ? ` — ${e.motivoRecusa}` : ''}</p>
              <AccoesMeuEspaco espaco={e} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
