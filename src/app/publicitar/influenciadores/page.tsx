import type { Metadata } from 'next';
import Link from 'next/link';
import { Avatar } from '@/componentes/publicidade/Avatar';
import { RedesInfluenciador } from '@/componentes/publicidade/RedesInfluenciador';
import { listarInfluenciadores } from '@/servidor/servicos/influenciadores';
import { formatarKz } from '@/utilitarios/formatar';

export const revalidate = 60;
export const metadata: Metadata = { title: 'Influenciadores', description: 'Influenciadores disponíveis para divulgar o seu evento.' };

export default async function PaginaInfluenciadores() {
  const lista = await listarInfluenciadores();
  return (
    <section className="contentor pub">
      <h1 className="titulo-seccao">Influenciadores</h1>
      <p className="migalhas">Escolha quem vai divulgar o seu evento ao <Link href="/publicitar/criar">criar uma campanha</Link>.</p>
      {lista.length === 0 ? <p className="vazio">Ainda não há influenciadores aprovados. <Link href="/publicitar/influenciador">Cadastre-se</Link></p> : (
        <ul className="pub-influenciadores pub-influenciadores--catalogo">
          {lista.map((i) => (
            <li key={i.id} className="pub-influenciador">
              <div className="pub-influenciador__topo">
                <Avatar nome={i.nomeArtistico} foto={i.foto} tamanho={64} />
                <span className="pub-influenciador__nome"><strong>{i.nomeArtistico}</strong><small>{i.nicho} · {i.cidade}</small></span>
              </div>
              <p className="pub-influenciador__sobre">{i.descricao}</p>
              <p><strong>{i.seguidores.toLocaleString('pt-AO')}</strong> seguidores · a partir de <strong>{formatarKz(i.cacheBase)}</strong></p>
              <RedesInfluenciador i={i} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
