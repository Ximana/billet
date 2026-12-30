'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import { useT } from '@/i18n/cliente';

export function FormularioRepasse({ eventoId, valor }: { eventoId: string; valor: number }) {
  const t = useT();
  const router = useRouter();
  const [comprovativo, setComprovativo] = useState('');
  const [erro, setErro] = useState('');
  const [aTrabalhar, setATrabalhar] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (comprovativo.trim().length < 3) return setErro(t('Indique o número do comprovativo.'));
    if (!window.confirm(t('Confirma que a transferência já foi feita?'))) return;
    setATrabalhar(true);
    setErro('');
    try {
      await pedirApi(`/api/admin/repasses/${eventoId}`, { metodo: 'POST', corpo: { comprovativo: comprovativo.trim(), valor } });
      setComprovativo('');
      router.refresh();
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setATrabalhar(false);
    }
  }

  return (
    <form className="accao" onSubmit={enviar}>
      <input aria-label={t('Número do comprovativo')} placeholder={t('Número do comprovativo')} value={comprovativo} onChange={(e) => setComprovativo(e.target.value)} maxLength={120} />
      <button type="submit" className="botao botao--pequeno botao--verde" disabled={aTrabalhar}>{aTrabalhar ? t('A processar…') : t('Registar transferência')}</button>
      {erro && <em role="alert">{erro}</em>}
    </form>
  );
}
