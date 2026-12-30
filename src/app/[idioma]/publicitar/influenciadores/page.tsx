import type { Metadata } from 'next';
import { seo } from '@/utilitarios/seo';
import Link from 'next/link';
import { Avatar } from '@/componentes/publicidade/Avatar';
import { RedesInfluenciador } from '@/componentes/publicidade/RedesInfluenciador';
import { listarInfluenciadores } from '@/servidor/servicos/influenciadores';
import { formatarKz } from '@/utilitarios/formatar';
import { tradutor } from '@/i18n/traduzir';

export const revalidate = 60;
export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const { idioma } = await params; const t = tradutor(idioma);
  return seo(idioma, '/publicitar/influenciadores', { titulo: t('Influenciadores'), descricao: t('Influenciadores disponíveis para divulgar o seu evento.') });
}

export default async function PaginaInfluenciadores({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const lista = await listarInfluenciadores();
  return (
    <section className="contentor pub">
      <h1 className="titulo-seccao">{t('Influenciadores')}</h1>
      <p className="migalhas">{t('Escolha quem vai divulgar o seu evento ao')}{' '}<Link href="/publicitar/criar">{t('criar uma campanha')}</Link>.</p>
      {lista.length === 0 ? <p className="vazio">{t('Ainda não há influenciadores aprovados.')}{' '}<Link href="/publicitar/influenciador">{t('Cadastre-se')}</Link></p> : (
        <ul className="pub-influenciadores pub-influenciadores--catalogo">
          {lista.map((i) => (
            <li key={i.id} className="pub-influenciador">
              <div className="pub-influenciador__topo">
                <Avatar nome={i.nomeArtistico} foto={i.foto} tamanho={64} />
                <span className="pub-influenciador__nome"><strong>{i.nomeArtistico}</strong><small>{i.nicho} · {i.cidade}</small></span>
              </div>
              <p className="pub-influenciador__sobre">{i.descricao}</p>
              <p><strong>{i.seguidores.toLocaleString(idioma === 'en' ? 'en-GB' : idioma)}</strong>{' '}{t('seguidores · a partir de')}{' '}<strong>{formatarKz(i.cacheBase, idioma)}</strong></p>
              <RedesInfluenciador i={i} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
