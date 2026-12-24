'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import { useT } from '@/i18n/cliente';

export function SeletorPapel({ id, papel, eu }: { id: string; papel: 'UTILIZADOR' | 'ADMIN'; eu: boolean }) {
  const t = useT();
  const router = useRouter();
  const [erro, setErro] = useState('');
  const [aTrabalhar, setATrabalhar] = useState(false);

  async function alterar(novo: string) {
    if (!window.confirm(novo === 'ADMIN' ? t('Dar acesso de administrador a este utilizador?') : t('Retirar o acesso de administrador?'))) return;
    setATrabalhar(true);
    setErro('');
    try {
      await pedirApi(`/api/admin/utilizadores/${id}/papel`, { metodo: 'PATCH', corpo: { papel: novo } });
      router.refresh();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setATrabalhar(false);
    }
  }

  return (
    <span className="accao">
      <select value={papel} disabled={eu || aTrabalhar} onChange={(e) => alterar(e.target.value)} aria-label={t('Papel do utilizador')}>
        <option value="UTILIZADOR">{t('Utilizador')}</option>
        <option value="ADMIN">{t('Administrador')}</option>
      </select>
      {erro && <em role="alert">{erro}</em>}
    </span>
  );
}
