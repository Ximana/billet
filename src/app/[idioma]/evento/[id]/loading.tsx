'use client';

import { Esqueleto } from '@/componentes/ui/Esqueletos';
import { useT } from '@/i18n/cliente';

export default function CarregamentoEvento() {
  const t = useT();
  return (
    <section className="contentor evento" role="status" aria-label={t('A carregar evento')}>
      <span className="esqueleto" style={{ aspectRatio: '4 / 5', maxWidth: 288, borderRadius: 0 }} aria-hidden="true" />
      <div style={{ display: 'grid', gap: '.8rem', alignContent: 'start' }}>
        <Esqueleto altura="1.2rem" largura="40%" /><Esqueleto /><Esqueleto largura="70%" /><Esqueleto largura="55%" />
      </div>
      <div style={{ display: 'grid', gap: '.8rem', alignContent: 'start' }}>
        <Esqueleto altura="1.2rem" largura="40%" /><Esqueleto /><Esqueleto largura="60%" />
      </div>
      <div style={{ display: 'grid', gap: '.8rem', alignContent: 'start' }}>
        <Esqueleto altura="3rem" raio="999px" /><Esqueleto altura="3rem" raio="999px" />
      </div>
    </section>
  );
}
