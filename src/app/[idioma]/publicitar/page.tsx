import type { Metadata } from 'next';
import { seo } from '@/utilitarios/seo';
import Link from 'next/link';
import { COMISSAO_PERCENTAGEM, PACOTES } from '@/utilitarios/publicidade';
import { formatarKz } from '@/utilitarios/formatar';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const { idioma } = await params; const t = tradutor(idioma);
  return seo(idioma, '/publicitar', { titulo: t('Publicitar'), descricao: t('Divulgue o seu evento no site e nas redes sociais da Billet, com influenciadores à sua escolha.') });
}

const PASSOS = [
  ['Preencha os dados do evento', 'Nome, datas, local, cartaz e, se quiser, a ligação onde as pessoas compram os ingressos.'],
  ['Escolha o pacote e pague', 'Multicaixa Express ou referência. A nossa equipa revê o anúncio e coloca-o no ar.'],
  ['Escolha influenciadores (opcional)', 'Veja os perfis, faça a sua oferta e negoceie o cachê com cada um, aqui na Billet.'],
  ['Acompanhe a campanha', 'Veja o estado do anúncio, as publicações nas redes e as negociações na página «As minhas campanhas».'],
];

export default async function PaginaPublicitar({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  return (
    <section className="contentor pub">
      <header className="pub-heroi">
        <h1>{t('Publicite o seu evento na Billet')}</h1>
        <p>{t('Divulgação no site, nas nossas redes sociais e com influenciadores. Sem vender ingressos connosco: o seu evento, a sua bilheteira.')}</p>
        <div className="pub-heroi__accoes">
          <Link href="/publicitar/criar" className="botao botao--verde">{t('Criar campanha')}</Link>
          <Link href="/publicitar/campanhas" className="botao botao--contorno">{t('As minhas campanhas')}</Link>
        </div>
      </header>

      <div className="pub-servicos">
        <article><h2>{t('No site')}</h2><p>{t('O seu evento na secção «Eventos publicitados», com página própria e ligação para os seus ingressos. Os pacotes superiores aparecem também na página inicial.')}</p></article>
        <article><h2>{t('Nas redes sociais')}</h2><p>{t('Publicações nas redes da Billet, feitas pela nossa equipa, para chegar a quem já nos segue.')}</p></article>
        <article><h2>{t('Com influenciadores')}</h2><p>{t('Escolha os influenciadores cadastrados e negoceie o cachê com eles. A Billet intermedeia e retém {COMISSAO_PERCENTAGEM}% do valor acordado.', { COMISSAO_PERCENTAGEM })}</p></article>
      </div>

      <h2 className="pub-titulo">{t('Pacotes')}</h2>
      <div className="pub-pacotes pub-pacotes--lista">
        {PACOTES.map((p) => (
          <article key={p.id} className={`pub-pacote${p.id === 'SITE_REDES' ? ' pub-pacote--activo' : ''}`}>
            <strong>{t(p.nome)}</strong>
            <span className="pub-pacote__preco">{formatarKz(p.preco, idioma)}</span>
            <ul>
              <li>{t('{dias} dias no site', { dias: p.dias })}</li>
              <li>{p.publicacoesRedes > 0 ? t('{publicacoesRedes} publicações nas redes sociais', { publicacoesRedes: p.publicacoesRedes }) : t('Sem redes sociais')}</li>
              <li>{p.paginaInicial ? t('Destaque na página inicial') : t('Secção «Eventos publicitados»')}</li>
              <li>{t('Influenciadores à sua escolha (cachê à parte)')}</li>
            </ul>
          </article>
        ))}
      </div>

      <h2 className="pub-titulo">{t('Como funciona')}</h2>
      <ol className="pub-passos">
        {PASSOS.map(([titulo, d]) => <li key={titulo}><strong>{t(titulo)}</strong><span>{t(d)}</span></li>)}
      </ol>

      <div className="pub-influenciador-cta">
        <div>
          <h2>{t('É influenciador?')}</h2>
          <p>{t('Cadastre-se, receba propostas de eventos e negocie o seu cachê. Fica com {n}% do valor acordado.', { n: 100 - COMISSAO_PERCENTAGEM })}</p>
        </div>
        <div className="pub-heroi__accoes">
          <Link href="/publicitar/influenciador" className="botao botao--amarelo">{t('Cadastrar-me')}</Link>
          <Link href="/publicitar/influenciadores" className="botao botao--contorno">{t('Ver influenciadores')}</Link>
        </div>
      </div>
      <p className="pub-ajuda"><Link href="/anuncios">{t('Ver os eventos publicitados')}</Link></p>
    </section>
  );
}
