import type { Metadata, Viewport } from 'next';
import { Poppins } from 'next/font/google';
import { notFound } from 'next/navigation';
import { preconnect } from 'react-dom';
import { AvisoVerificacao } from '@/componentes/autenticacao/AvisoVerificacao';
import { Cabecalho } from '@/componentes/layout/Cabecalho';
import { Rodape } from '@/componentes/layout/Rodape';
import { Metricas } from '@/componentes/Metricas';
import { ProvedorGlobal } from '@/componentes/ProvedorGlobal';
import { ProvedorIdioma } from '@/i18n/cliente';
import { eIdioma, IDIOMAS } from '@/i18n/config';
import { urlSite } from '@/utilitarios/seo';
import { tradutor } from '@/i18n/traduzir';
import { emDemonstracao } from '@/servidor/pagamentos/demonstracao';
import '../globals.css';

const poppins = Poppins({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'], variable: '--fonte', display: 'swap' });

type Parametros = { params: Promise<{ idioma: string }> };

export const generateStaticParams = () => IDIOMAS.map((idioma) => ({ idioma }));

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return {
    metadataBase: new URL(urlSite()),
    manifest: '/manifest.webmanifest',
    icons: { icon: [{ url: '/icones/icone-32.png', sizes: '32x32' }, { url: '/icones/icone-192.png', sizes: '192x192' }], apple: '/icones/apple.png' },
    openGraph: { type: 'website', siteName: 'Billet', images: ['/og.png'] },
    title: { default: t('Billet | Cada evento a um ingresso de distância'), template: '%s | Billet' },
    description: t('Ecossistema digital de ticketing, gestão de eventos, pagamentos, controlo de acessos e inteligência comercial em Angola.'),
  };
}

export const viewport: Viewport = { themeColor: '#000000', colorScheme: 'only light', width: 'device-width', initialScale: 1 };

/**
 * O layout NÃO lê cookies nem a base de dados: assim as páginas públicas podem ser servidas de cache (ISR/CDN).
 * O estado da sessão é resolvido no navegador (ver SessaoContexto).
 */
export default async function LayoutRaiz({ children, params }: Parametros & { children: React.ReactNode }) {
  const { idioma } = await params;
  if (!eIdioma(idioma)) notFound();
  const t = tradutor(idioma);
  // Liga à CDN das imagens (DNS + TLS) em paralelo com o HTML: as imagens dos cartazes começam a descarregar mais cedo.
  if (process.env.CLOUDINARY_URL || process.env.CLOUDINARY_CLOUD_NAME) preconnect('https://res.cloudinary.com');
  return (
    <html lang={idioma} className={poppins.variable}>
      <body>
        <ProvedorIdioma idioma={idioma}>
        <ProvedorGlobal>
          <a href="#conteudo" className="saltar">{t('Saltar para o conteúdo')}</a>
          <Cabecalho />
          {emDemonstracao() && <p className="faixa-demonstracao" role="status">{t('Modo de demonstração: os pagamentos são simulados. Não é cobrado dinheiro e os ingressos não são válidos.')}</p>}
          <AvisoVerificacao />
          <main id="conteudo">{children}</main>
          <Rodape />
        </ProvedorGlobal>
        </ProvedorIdioma>
        <Metricas />
      </body>
    </html>
  );
}
