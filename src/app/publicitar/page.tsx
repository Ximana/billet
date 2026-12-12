import type { Metadata } from 'next';
import Link from 'next/link';
import { COMISSAO_PERCENTAGEM, PACOTES } from '@/utilitarios/publicidade';
import { formatarKz } from '@/utilitarios/formatar';

export const metadata: Metadata = {
  title: 'Publicitar',
  description: 'Divulgue o seu evento no site e nas redes sociais da Billet, com influenciadores à sua escolha.',
};

const PASSOS = [
  ['Preencha os dados do evento', 'Nome, datas, local, cartaz e, se quiser, a ligação onde as pessoas compram os ingressos.'],
  ['Escolha o pacote e pague', 'Multicaixa Express ou referência. A nossa equipa revê o anúncio e coloca-o no ar.'],
  ['Escolha influenciadores (opcional)', 'Veja os perfis, faça a sua oferta e negoceie o cachê com cada um, aqui na Billet.'],
  ['Acompanhe a campanha', 'Veja o estado do anúncio, as publicações nas redes e as negociações na página «As minhas campanhas».'],
];

export default function PaginaPublicitar() {
  return (
    <section className="contentor pub">
      <header className="pub-heroi">
        <h1>Publicite o seu evento na Billet</h1>
        <p>Divulgação no site, nas nossas redes sociais e com influenciadores. Sem vender ingressos connosco: o seu evento, a sua bilheteira.</p>
        <div className="pub-heroi__accoes">
          <Link href="/publicitar/criar" className="botao botao--verde">Criar campanha</Link>
          <Link href="/publicitar/campanhas" className="botao botao--contorno">As minhas campanhas</Link>
        </div>
      </header>

      <div className="pub-servicos">
        <article><h2>No site</h2><p>O seu evento na secção «Eventos publicitados», com página própria e ligação para os seus ingressos. Os pacotes superiores aparecem também na página inicial.</p></article>
        <article><h2>Nas redes sociais</h2><p>Publicações nas redes da Billet, feitas pela nossa equipa, para chegar a quem já nos segue.</p></article>
        <article><h2>Com influenciadores</h2><p>Escolha os influenciadores cadastrados e negoceie o cachê com eles. A Billet intermedeia e retém {COMISSAO_PERCENTAGEM}% do valor acordado.</p></article>
      </div>

      <h2 className="pub-titulo">Pacotes</h2>
      <div className="pub-pacotes pub-pacotes--lista">
        {PACOTES.map((p) => (
          <article key={p.id} className={`pub-pacote${p.id === 'SITE_REDES' ? ' pub-pacote--activo' : ''}`}>
            <strong>{p.nome}</strong>
            <span className="pub-pacote__preco">{formatarKz(p.preco)}</span>
            <ul>
              <li>{p.dias} dias no site</li>
              <li>{p.publicacoesRedes > 0 ? `${p.publicacoesRedes} publicações nas redes sociais` : 'Sem redes sociais'}</li>
              <li>{p.paginaInicial ? 'Destaque na página inicial' : 'Secção «Eventos publicitados»'}</li>
              <li>Influenciadores à sua escolha (cachê à parte)</li>
            </ul>
          </article>
        ))}
      </div>

      <h2 className="pub-titulo">Como funciona</h2>
      <ol className="pub-passos">
        {PASSOS.map(([t, d]) => <li key={t}><strong>{t}</strong><span>{d}</span></li>)}
      </ol>

      <div className="pub-influenciador-cta">
        <div>
          <h2>É influenciador?</h2>
          <p>Cadastre-se, receba propostas de eventos e negocie o seu cachê. Fica com {100 - COMISSAO_PERCENTAGEM}% do valor acordado.</p>
        </div>
        <div className="pub-heroi__accoes">
          <Link href="/publicitar/influenciador" className="botao botao--amarelo">Cadastrar-me</Link>
          <Link href="/publicitar/influenciadores" className="botao botao--contorno">Ver influenciadores</Link>
        </div>
      </div>
      <p className="pub-ajuda"><Link href="/anuncios">Ver os eventos publicitados</Link></p>
    </section>
  );
}
