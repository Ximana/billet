'use client';

import Link from 'next/link';
import { semIdioma } from '@/i18n/enderecos';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useCarrinho } from '@/contextos/CarrinhoContexto';
import { useSessao } from '@/contextos/SessaoContexto';
import { useT } from '@/i18n/cliente';
import { SeletorIdioma } from './SeletorIdioma';
import { IconeCarrinho, IconeFechar, IconeMenu, IconeUtilizador } from '@/componentes/ui/Icones';
import { Logo } from '@/componentes/ui/Logo';

const LIGACOES = [
  { href: '/', rotulo: 'Início', activa: (p: string) => p === '/' },
  { href: '/categorias', rotulo: 'Categorias', activa: (p: string) => ['/categorias', '/evento', '/pagamento', '/pesquisa'].some((b) => p.startsWith(b)) },
  { href: '/sobre', rotulo: 'Sobre a Billet', activa: (p: string) => p.startsWith('/sobre') },
  { href: '/vender', rotulo: 'Vender Billet', activa: (p: string) => p.startsWith('/vender') },
  { href: '/lugares', rotulo: 'Lugares', activa: (p: string) => p.startsWith('/lugares') },
  { href: '/publicitar', rotulo: 'Publicitar', activa: (p: string) => p.startsWith('/publicitar') || p.startsWith('/anuncios') },
];

/** Largura (px) a partir da qual o cabeçalho passa a ser o de computador. Tem de coincidir com o @media do CSS. */
const LARGURA_MOBILE = 860;

export function Cabecalho() {
  // No servidor o caminho traz o prefixo interno do idioma (ver middleware); no navegador não.
  const caminho = semIdioma(usePathname());
  const t = useT();
  const router = useRouter();
  const { quantidadeTotal, carregado } = useCarrinho();
  const { utilizador, pronta, sair } = useSessao();
  const [menuAberto, setMenuAberto] = useState(false);
  const [contaAberta, setContaAberta] = useState(false);
  const contaRef = useRef<HTMLDivElement>(null);
  const botaoContaRef = useRef<HTMLButtonElement>(null);

  const itensCarrinho = carregado ? quantidadeTotal : 0;

  // Mudou de página: fecha o menu lateral e o menu da conta.
  useEffect(() => {
    setMenuAberto(false);
    setContaAberta(false);
  }, [caminho]);

  // Menu da conta: fecha ao clicar/tocar fora dele ou ao carregar em Esc.
  useEffect(() => {
    if (!contaAberta) return;
    const fora = (e: PointerEvent) => {
      if (contaRef.current && !contaRef.current.contains(e.target as Node)) setContaAberta(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setContaAberta(false);
        botaoContaRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', fora);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('pointerdown', fora);
      document.removeEventListener('keydown', tecla);
    };
  }, [contaAberta]);

  // Menu lateral (mobile): bloqueia o scroll da página, fecha com Esc e se o ecrã passar a ser largo.
  useEffect(() => {
    if (!menuAberto) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setMenuAberto(false);
    const mq = window.matchMedia(`(min-width: ${LARGURA_MOBILE + 1}px)`);
    const largo = (e: MediaQueryListEvent) => e.matches && setMenuAberto(false);
    document.addEventListener('keydown', tecla);
    mq.addEventListener('change', largo);
    return () => {
      document.body.style.overflow = anterior;
      document.removeEventListener('keydown', tecla);
      mq.removeEventListener('change', largo);
    };
  }, [menuAberto]);

  return (
    <header className="cabecalho">
      <div className="cabecalho__interior">
        <Link href="/" className="logo" aria-label={t('Billet, página inicial')}>
          <Logo prioridade />
        </Link>

        <div className={`cabecalho__fundo${menuAberto ? ' cabecalho__fundo--visivel' : ''}`} onClick={() => setMenuAberto(false)} aria-hidden="true" />

        <nav id="menu-principal" className={`cabecalho__nav${menuAberto ? ' cabecalho__nav--aberto' : ''}`} aria-label={t('Principal')}>
          <div className="cabecalho__nav-topo">
            <span className="logo"><Logo /></span>
            <button type="button" className="cabecalho__fechar" aria-label={t('Fechar menu')} onClick={() => setMenuAberto(false)}>
              <IconeFechar />
            </button>
          </div>
          {LIGACOES.map((l, i) => (
            <Link
              key={l.href}
              href={l.href}
              style={{ '--i': i } as CSSProperties}
              className={l.activa(caminho) ? 'activa' : undefined}
              aria-current={l.activa(caminho) ? 'page' : undefined}
              onClick={() => setMenuAberto(false)}
            >
              {t(l.rotulo)}
            </Link>
          ))}
        </nav>

        <div className="cabecalho__conta">
          <SeletorIdioma />

          {!pronta ? (
            <span className="conta-placeholder" aria-hidden="true" />
          ) : utilizador ? (
            <div className="conta-menu" ref={contaRef}>
              <button
                ref={botaoContaRef}
                type="button"
                className="conta-menu__botao"
                aria-haspopup="menu"
                aria-expanded={contaAberta}
                aria-label={t('Conta de {nome}', { nome: utilizador.nome })}
                onClick={() => setContaAberta((a) => !a)}
              >
                <IconeUtilizador />
                <span className="conta-menu__nome">{utilizador.nome}</span>
              </button>
              {contaAberta && (
                // Qualquer clique num item (ligação ou botão) fecha o menu.
                <div className="conta-menu__lista" role="menu" onClick={() => setContaAberta(false)}>
                  <Link href="/conta" role="menuitem">{t('A minha conta')}</Link>
                  <Link href="/meus-ingressos" role="menuitem">{t('Meus ingressos')}</Link>
                  <Link href="/favoritos" role="menuitem">{t('Favoritos')}</Link>
                  <Link href="/vender/gerir" role="menuitem">{t('Gerir eventos')}</Link>
                  <Link href="/lugares/meus" role="menuitem">{t('Os meus espaços')}</Link>
                  {utilizador.papel === 'ADMIN' && <Link href="/administracao" role="menuitem">{t('Administração')}</Link>}
                  <button type="button" role="menuitem" onClick={async () => { await sair(); router.push('/'); router.refresh(); }}>{t('Sair')}</button>
                </div>
              )}
            </div>
          ) : (
            <>
              <span className="conta-entrar">
                <IconeUtilizador />
                <span><Link href="/entrar">{t('Entrar')}</Link> | <Link href="/registar">{t('Registar')}</Link></span>
              </span>
              <Link href="/entrar" className="conta-icone" aria-label={t('Entrar ou registar')}>
                <IconeUtilizador />
              </Link>
            </>
          )}

          <Link href="/carrinho" className="botao botao--amarelo cabecalho__carrinho" aria-label={t(itensCarrinho === 1 ? 'Meu carrinho, {n} item' : 'Meu carrinho, {n} itens', { n: itensCarrinho })}>
            <IconeCarrinho />
            <span className="cabecalho__carrinho-texto">{t('Meu Carrinho ({n})', { n: itensCarrinho })}</span>
            {itensCarrinho > 0 && <span className="cabecalho__balao" aria-hidden="true">{itensCarrinho > 99 ? '99+' : itensCarrinho}</span>}
          </Link>
        </div>

        <button
          type="button"
          className="cabecalho__menu"
          aria-expanded={menuAberto}
          aria-controls="menu-principal"
          aria-label={t('Abrir menu')}
          onClick={() => setMenuAberto(true)}
        >
          <IconeMenu />
        </button>
      </div>
    </header>
  );
}
