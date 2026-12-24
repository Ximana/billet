'use client';

import { useState } from 'react';
import { ImagemCloudinary } from '@/componentes/ui/ImagemCloudinary';
import { useT } from '@/i18n/cliente';

export function GaleriaEspaco({ imagens, nome }: { imagens: string[]; nome: string }) {
  const t = useT();
  const [activa, setActiva] = useState(0);
  if (imagens.length === 0) return null;
  return (
    <div className="lugar-galeria">
      <div className="lugar-galeria__principal">
        <ImagemCloudinary src={imagens[activa]} alt={t('{nome} — foto {n}', { nome, n: activa + 1 })} fill sizes="(max-width: 900px) 100vw, 640px" priority quality={80} proporcao="4:3" />
      </div>
      {imagens.length > 1 && (
        <ul className="lugar-galeria__miniaturas">
          {imagens.map((u, i) => (
            <li key={u}>
              <button type="button" className={i === activa ? 'activa' : undefined} onClick={() => setActiva(i)} aria-label={t('Ver foto {n}', { n: i + 1 })} aria-current={i === activa}>
                <ImagemCloudinary src={u} alt="" width={96} height={72} sizes="96px" proporcao="4:3" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
