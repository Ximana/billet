'use client';

import Link from 'next/link';
import { useT } from '@/i18n/cliente';

/** Caixa de aceitação. As ligações abrem noutro separador para não se perder o que já foi preenchido. */
export function AceitarTermos({ marcado, aoMudar, erro }: { marcado: boolean; aoMudar: (v: boolean) => void; erro?: string }) {
  const t = useT();
  const ligar = (doc: string, texto: string) => <Link href={`/legal/${doc}`} target="_blank">{texto}</Link>;
  return (
    <div className="aceitar">
      <label>
        <input type="checkbox" checked={marcado} onChange={(e) => aoMudar(e.target.checked)} aria-invalid={!!erro} />
        <span>
          {t('Li e aceito os')}{' '}{ligar('termos', t('Termos de utilização'))}{t(', a')}{' '}{ligar('privacidade', t('Política de privacidade'))}{' '}{t('e a')}{' '}{ligar('reembolsos', t('Política de reembolso'))}.
        </span>
      </label>
      {erro && <em role="alert">{erro}</em>}
    </div>
  );
}

/** Aviso nos formulários de organizador, influenciador e espaço. */
export function AvisoCondicoes({ documento }: { documento: 'organizadores' | 'influenciadores' | 'espacos' }) {
  const t = useT();
  return (
    <p className="aceitar aceitar--nota">
      {t('Ao submeter, aceita as')}{' '}<Link href={`/legal/${documento}`} target="_blank">{t('condições aplicáveis')}</Link>.
    </p>
  );
}
