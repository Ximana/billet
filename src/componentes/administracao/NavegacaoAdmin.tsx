'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface Props { pendentes: number; reembolsos: number }

export function NavegacaoAdmin({ pendentes, reembolsos }: Props) {
  const caminho = usePathname();
  const ligacoes = [
    { href: '/administracao', rotulo: 'Resumo' },
    { href: '/administracao/eventos', rotulo: 'Eventos', n: pendentes },
    { href: '/administracao/reembolsos', rotulo: 'Reembolsos', n: reembolsos },
    { href: '/administracao/utilizadores', rotulo: 'Utilizadores' },
    { href: '/administracao/emails', rotulo: 'Emails' },
  ];
  return (
    <nav className="admin__nav" aria-label="Administração">
      {ligacoes.map((l) => {
        const activa = l.href === '/administracao' ? caminho === l.href : caminho.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} className={activa ? 'activa' : undefined} aria-current={activa ? 'page' : undefined}>
            {l.rotulo}{!!l.n && <span className="admin__contador">{l.n}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
