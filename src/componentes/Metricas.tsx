'use client';

import { useReportWebVitals } from 'next/web-vitals';

// Só 20 % das sessões enviam métricas: o suficiente para ver tendências sem custo.
const AMOSTRA = typeof window !== 'undefined' && Math.random() < 0.2;

/** Envia LCP, INP, CLS, FCP e TTFB reais dos visitantes para `/api/metricas` (ver README, «Desempenho»). */
export function Metricas() {
  useReportWebVitals((m) => {
    if (!AMOSTRA) return;
    const corpo = JSON.stringify({
      nome: m.name, valor: Math.round(m.name === 'CLS' ? m.value * 1000 : m.value), avaliacao: m.rating, caminho: location.pathname,
    });
    navigator.sendBeacon?.('/api/metricas', new Blob([corpo], { type: 'application/json' }));
  });
  return null;
}
