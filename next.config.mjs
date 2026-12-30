// Em modo «report-only»: não bloqueia nada, só regista nos logs o que seria bloqueado. Depois de observar, passar a impor.
const politicaConteudo = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com",
  "media-src 'self' blob: https://res.cloudinary.com",
  "connect-src 'self' https://api.cloudinary.com",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'report-uri /api/internos/csp',
].join('; ');

/** @type {import('next').NextConfig} */
const configuracao = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  images: {
    // Imagens dos eventos: entregues pelo Cloudinary (carregador em ImagemCloudinary, sem passar por aqui).
    // Este otimizador só serve ficheiros antigos e imagens de `public/`: AVIF/WebP, cache de 30 dias.
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    deviceSizes: [360, 640, 828, 1080, 1280, 1600],
    imageSizes: [96, 160, 256, 320],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Em desenvolvimento o Next usa eval, o que só geraria ruído.
          ...(process.env.NODE_ENV === 'production' ? [{ key: 'Content-Security-Policy-Report-Only', value: politicaConteudo }] : []),
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
        ],
      },
      // Imagens estáticas do projecto: cache longa no navegador, revalidação em segundo plano.
      { source: '/imagens/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
    ];
  },
};

export default configuracao;
