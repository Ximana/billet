import type { Metadata, Viewport } from 'next';
import { Poppins } from 'next/font/google';
import { preconnect } from 'react-dom';
import { AvisoVerificacao } from '@/componentes/autenticacao/AvisoVerificacao';
import { Cabecalho } from '@/componentes/layout/Cabecalho';
import { Rodape } from '@/componentes/layout/Rodape';
import { Metricas } from '@/componentes/Metricas';
import { ProvedorGlobal } from '@/componentes/ProvedorGlobal';
import './globals.css';

const poppins = Poppins({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'], variable: '--fonte', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Billet | Cada evento a um ingresso de distância', template: '%s | Billet' },
  description: 'Ecossistema digital de ticketing, gestão de eventos, pagamentos, controlo de acessos e inteligência comercial em Angola.',
};

export const viewport: Viewport = { themeColor: '#000000', colorScheme: 'only light', width: 'device-width', initialScale: 1 };

/**
 * O layout NÃO lê cookies nem a base de dados: assim as páginas públicas podem ser servidas de cache (ISR/CDN).
 * O estado da sessão é resolvido no navegador (ver SessaoContexto).
 */
export default function LayoutRaiz({ children }: { children: React.ReactNode }) {
  // Liga à CDN das imagens (DNS + TLS) em paralelo com o HTML: as imagens dos cartazes começam a descarregar mais cedo.
  if (process.env.CLOUDINARY_URL || process.env.CLOUDINARY_CLOUD_NAME) preconnect('https://res.cloudinary.com');
  return (
    <html lang="pt-AO" className={poppins.variable}>
      <body>
        <ProvedorGlobal>
          <a href="#conteudo" className="saltar">Saltar para o conteúdo</a>
          <Cabecalho />
          <AvisoVerificacao />
          <main id="conteudo">{children}</main>
          <Rodape />
        </ProvedorGlobal>
        <Metricas />
      </body>
    </html>
  );
}
