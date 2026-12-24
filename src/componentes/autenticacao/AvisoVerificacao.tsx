'use client';

import { useSessao } from '@/contextos/SessaoContexto';
import { ReenviarVerificacao } from './ReenviarVerificacao';
import { useT } from '@/i18n/cliente';

/** Faixa por baixo do cabeçalho enquanto o email não estiver confirmado. */
export function AvisoVerificacao() {
  const t = useT();
  const { utilizador, pronta } = useSessao();
  if (!pronta || !utilizador || utilizador.emailVerificado) return null;
  return (
    <div className="faixa-aviso" role="status">
      <span>{t('Confirme o seu email')}{utilizador.email ? ` (${utilizador.email})` : ''}{' '}{t('para poder comprar ingressos e criar eventos.')}</span>
      <ReenviarVerificacao classe="botao--contorno" />
    </div>
  );
}
