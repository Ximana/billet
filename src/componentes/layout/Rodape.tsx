import Link from 'next/link';
import { Logo } from '@/componentes/ui/Logo';

export function Rodape() {
  return (
    <footer className="rodape">
      <div className="rodape__interior">
        <div>
          <p className="logo logo--pequeno"><Logo /></p>
          <p className="rodape__texto">
            Ecossistema digital de ticketing, gestão de eventos, pagamentos, controlo de acessos e inteligência comercial.
          </p>
        </div>
        <nav aria-label="Navegação do rodapé">
          <h2>Navegação</h2>
          <Link href="/">Início</Link>
          <Link href="/categorias">Categorias</Link>
          <Link href="/sobre">Sobre a Billet</Link>
          <Link href="/vender">Vender Billet</Link>
          <Link href="/lugares">Lugares para evento</Link>
          <Link href="/publicitar">Publicitar</Link>
        </nav>
        <div>
          <h2>Contacte-nos</h2>
          <a href="mailto:info@billetangola.ao">info@billetangola.ao</a>
          <a href="tel:+244900000000">+244 900 000 000</a>
        </div>
        <div className="rodape__direitos">
          <p>© 2026 Billet</p>
          <p>Rua projectada, Morro Bento, Luanda</p>
        </div>
      </div>
    </footer>
  );
}
