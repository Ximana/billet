'use client';

import { useState } from 'react';
import { ImagemCloudinary } from '@/componentes/ui/ImagemCloudinary';

export function GaleriaEspaco({ imagens, nome }: { imagens: string[]; nome: string }) {
  const [activa, setActiva] = useState(0);
  if (imagens.length === 0) return null;
  return (
    <div className="lugar-galeria">
      <div className="lugar-galeria__principal">
        <ImagemCloudinary src={imagens[activa]} alt={`${nome} — foto ${activa + 1}`} fill sizes="(max-width: 900px) 100vw, 640px" priority quality={80} proporcao="4:3" />
      </div>
      {imagens.length > 1 && (
        <ul className="lugar-galeria__miniaturas">
          {imagens.map((u, i) => (
            <li key={u}>
              <button type="button" className={i === activa ? 'activa' : undefined} onClick={() => setActiva(i)} aria-label={`Ver foto ${i + 1}`} aria-current={i === activa}>
                <ImagemCloudinary src={u} alt="" width={96} height={72} sizes="96px" proporcao="4:3" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
