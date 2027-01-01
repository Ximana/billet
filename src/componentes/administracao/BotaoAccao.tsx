'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import { useT } from '@/i18n/cliente';

interface Props {
  url: string;
  rotulo: string;
  metodo?: 'POST' | 'PATCH' | 'DELETE';
  corpo?: unknown;
  classe?: string;
  /** Pergunta de confirmação antes de executar. */
  confirmacao?: string;
}

/** Botão que chama a API e actualiza a página. Mostra o erro por baixo, se existir. */
export function BotaoAccao({ url, rotulo, metodo = 'POST', corpo, classe = 'botao--verde', confirmacao }: Props) {
  const t = useT();
  const router = useRouter();
  const [aTrabalhar, setATrabalhar] = useState(false);
  const [erro, setErro] = useState('');

  async function executar() {
    if (confirmacao && !window.confirm(confirmacao)) return;
    setATrabalhar(true);
    setErro('');
    try {
      await pedirApi(url, { metodo, corpo });
      router.refresh();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setATrabalhar(false);
    }
  }

  return (
    <span className="accao">
      <button type="button" className={`botao botao--pequeno ${classe}`} onClick={executar} disabled={aTrabalhar}>
        {aTrabalhar ? t('A processar…') : rotulo}
      </button>
      {erro && <em role="alert">{erro}</em>}
    </span>
  );
}
