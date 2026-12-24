'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Espaco } from '@/tipos';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import { useT } from '@/i18n/cliente';

export function AccoesMeuEspaco({ espaco }: { espaco: Espaco }) {
  const t = useT();
  const router = useRouter();
  const [erro, setErro] = useState('');
  const [aTrabalhar, setATrabalhar] = useState(false);
  async function alterar(accao: 'ARQUIVAR' | 'REACTIVAR') {
    setErro('');
    setATrabalhar(true);
    try {
      await pedirApi(`/api/espacos/${espaco.id}`, { metodo: 'PATCH', corpo: { accao } });
      router.refresh();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setATrabalhar(false);
    }
  }
  return (
    <div className="compra__accoes">
      {espaco.estado === 'PUBLICADO' && <Link href={`/lugares/${espaco.id}`} className="botao botao--pequeno botao--verde">{t('Ver no catálogo')}</Link>}
      <Link href={`/lugares/meus/${espaco.id}/editar`} className="botao botao--pequeno botao--amarelo">{t('Editar')}</Link>
      {espaco.estado === 'ARQUIVADO'
        ? <button type="button" className="botao botao--pequeno botao--contorno" disabled={aTrabalhar} onClick={() => alterar('REACTIVAR')}>{t('Reactivar')}</button>
        : <button type="button" className="botao botao--pequeno botao--vermelho" disabled={aTrabalhar} onClick={() => alterar('ARQUIVAR')}>{t('Arquivar')}</button>}
      {erro && <em role="alert">{erro}</em>}
    </div>
  );
}
