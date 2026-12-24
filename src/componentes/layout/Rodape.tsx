'use client';

import Link from 'next/link';
import { useT } from '@/i18n/cliente';
import { Logo } from '@/componentes/ui/Logo';

export function Rodape() {
  const t = useT();
  return (
    <footer className="rodape">
      <div className="rodape__interior">
        <div>
          <p className="logo logo--pequeno"><Logo /></p>
          <p className="rodape__texto">
            {t('Ecossistema digital de ticketing, gestão de eventos, pagamentos, controlo de acessos e inteligência comercial.')}
          </p>
        </div>
        <nav aria-label={t('Navegação do rodapé')}>
          <h2>{t('Navegação')}</h2>
          <Link href="/">{t('Início')}</Link>
          <Link href="/categorias">{t('Categorias')}</Link>
          <Link href="/sobre">{t('Sobre a Billet')}</Link>
          <Link href="/vender">{t('Vender Billet')}</Link>
          <Link href="/lugares">{t('Lugares para evento')}</Link>
          <Link href="/publicitar">{t('Publicitar')}</Link>
        </nav>
        <div>
          <h2>{t('Contacte-nos')}</h2>
          <a href="mailto:info@billetangola.ao">info@billetangola.ao</a>
          <a href="tel:+244900000000">+244 900 000 000</a>
        </div>
        <div className="rodape__direitos">
          <p>© 2026 Billet</p>
          <p>{t('Rua projectada, Morro Bento, Luanda')}</p>
        </div>
      </div>
    </footer>
  );
}
