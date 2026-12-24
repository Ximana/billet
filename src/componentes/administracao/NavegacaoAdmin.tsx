'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useT } from '@/i18n/cliente';

interface Props { pendentes: number; reembolsos: number; campanhas: number; influenciadores: number; lugares: number }

export function NavegacaoAdmin({ pendentes, reembolsos, campanhas, influenciadores, lugares }: Props) {
  const t = useT();
  const caminho = usePathname();
  const ligacoes = [
    { href: '/administracao', rotulo: 'Resumo' },
    { href: '/administracao/eventos', rotulo: 'Eventos', n: pendentes },
    { href: '/administracao/reembolsos', rotulo: 'Reembolsos', n: reembolsos },
    { href: '/administracao/publicidade', rotulo: 'Publicidade', n: campanhas },
    { href: '/administracao/influenciadores', rotulo: 'Influenciadores', n: influenciadores },
    { href: '/administracao/lugares', rotulo: 'Lugares', n: lugares },
    { href: '/administracao/utilizadores', rotulo: 'Utilizadores' },
    { href: '/administracao/emails', rotulo: 'Emails' },
  ];
  return (
    <nav className="admin__nav" aria-label={t('Administração')}>
      {ligacoes.map((l) => {
        const activa = l.href === '/administracao' ? caminho === l.href : caminho.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} className={activa ? 'activa' : undefined} aria-current={activa ? 'page' : undefined}>
            {t(l.rotulo)}{!!l.n && <span className="admin__contador">{l.n}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
