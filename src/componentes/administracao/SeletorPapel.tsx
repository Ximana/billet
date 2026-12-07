'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { mensagemDeErro, pedirApi } from '@/servicos/api';

export function SeletorPapel({ id, papel, eu }: { id: string; papel: 'UTILIZADOR' | 'ADMIN'; eu: boolean }) {
  const router = useRouter();
  const [erro, setErro] = useState('');
  const [aTrabalhar, setATrabalhar] = useState(false);

  async function alterar(novo: string) {
    if (!window.confirm(novo === 'ADMIN' ? 'Dar acesso de administrador a este utilizador?' : 'Retirar o acesso de administrador?')) return;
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
      <select value={papel} disabled={eu || aTrabalhar} onChange={(e) => alterar(e.target.value)} aria-label="Papel do utilizador">
        <option value="UTILIZADOR">Utilizador</option>
        <option value="ADMIN">Administrador</option>
      </select>
      {erro && <em role="alert">{erro}</em>}
    </span>
  );
}
