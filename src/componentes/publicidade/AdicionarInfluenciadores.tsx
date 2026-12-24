'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { InfluenciadorPublico } from '@/tipos';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import { CACHE_MINIMO } from '@/utilitarios/publicidade';
import { SeletorInfluenciadores, type Escolhas } from './SeletorInfluenciadores';
import { useT } from '@/i18n/cliente';

interface Props { campanhaId: string; disponiveis: InfluenciadorPublico[]; ja: number }

/** Convida mais influenciadores para uma campanha já criada. */
export function AdicionarInfluenciadores({ campanhaId, disponiveis, ja }: Props) {
  const t = useT();
  const router = useRouter();
  const [escolhas, setEscolhas] = useState<Escolhas>({});
  const [erro, setErro] = useState('');
  const [aEnviar, setAEnviar] = useState(false);

  async function enviar() {
    setErro('');
    if (Object.values(escolhas).some((v) => !(Number(v) >= CACHE_MINIMO))) return setErro(t('Cada oferta deve ser de, pelo menos, 5 000 Kz.'));
    setAEnviar(true);
    try {
      await pedirApi(`/api/publicidade/campanhas/${campanhaId}/propostas`, { metodo: 'POST', corpo: { influenciadores: Object.entries(escolhas).map(([id, v]) => ({ id, cache: Number(v) })) } });
      setEscolhas({});
      router.refresh();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setAEnviar(false);
    }
  }

  return (
    <details className="pub-adicionar">
      <summary>{t('+ Convidar influenciadores')}</summary>
      <SeletorInfluenciadores influenciadores={disponiveis} escolhas={escolhas} aoAlterar={setEscolhas} ja={ja} />
      {erro && <em role="alert">{erro}</em>}
      <button type="button" className="botao botao--verde botao--pequeno" disabled={aEnviar || Object.keys(escolhas).length === 0} onClick={enviar}>
        {aEnviar ? t('A enviar…') : t('Enviar propostas')}
      </button>
    </details>
  );
}
