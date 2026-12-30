'use client';

import Link from 'next/link';
import { EMPRESA } from '@/config/empresa';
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
          <a href={`mailto:${EMPRESA.email}`}>{EMPRESA.email}</a>
          {EMPRESA.telefone && <a href={`tel:${EMPRESA.telefone.replace(/\s/g, '')}`}>{EMPRESA.telefone}</a>}
          <Link href="/contacto">{t('Contacto')}</Link>
          <Link href="/perguntas-frequentes">{t('Perguntas frequentes')}</Link>
        </div>
        <div className="rodape__direitos">
          <p className="rodape__legal">
            <Link href="/legal/termos">{t('Termos de utilização')}</Link>
            <Link href="/legal/privacidade">{t('Política de privacidade')}</Link>
            <Link href="/legal/reembolsos">{t('Política de reembolso')}</Link>
          </p>
          <p>© {new Date().getFullYear()} Billet</p>
          <p>{t(EMPRESA.morada)}</p>
        </div>
      </div>
    </footer>
  );
}
