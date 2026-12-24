'use client';

import { useState } from 'react';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import { useT } from '@/i18n/cliente';

export function ReenviarVerificacao({ classe = 'botao--amarelo' }: { classe?: string }) {
  const t = useT();
  const [estado, setEstado] = useState<'inicial' | 'a-enviar' | 'enviado'>('inicial');
  const [erro, setErro] = useState('');

  async function reenviar() {
    setEstado('a-enviar');
    setErro('');
    try {
      await pedirApi('/api/auth/reenviar-verificacao', { metodo: 'POST' });
      setEstado('enviado');
    } catch (e) {
      setErro(mensagemDeErro(e));
      setEstado('inicial');
    }
  }

  return (
    <span className="accao">
      <button type="button" className={`botao botao--pequeno ${classe}`} onClick={reenviar} disabled={estado !== 'inicial'}>
        {estado === 'a-enviar' ? t('A enviar…') : estado === 'enviado' ? t('Email enviado') : t('Reenviar email')}
      </button>
      {erro && <em role="alert">{erro}</em>}
    </span>
  );
}
