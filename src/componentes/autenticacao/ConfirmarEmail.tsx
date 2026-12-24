'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useSessao } from '@/contextos/SessaoContexto';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import { useT } from '@/i18n/cliente';

export function ConfirmarEmail({ token }: { token: string }) {
  const t = useT();
  const router = useRouter();
  const { actualizar } = useSessao();
  const [estado, setEstado] = useState<'inicial' | 'a-confirmar' | 'confirmado'>('inicial');
  const [erro, setErro] = useState('');

  async function confirmar() {
    setEstado('a-confirmar');
    setErro('');
    try {
      await pedirApi('/api/auth/verificar-email', { metodo: 'POST', corpo: { token } });
      setEstado('confirmado');
      await actualizar().catch(() => {}); // a faixa de aviso desaparece e as permissões passam a valer
      router.refresh();
    } catch (e) {
      setErro(mensagemDeErro(e));
      setEstado('inicial');
    }
  }

  if (estado === 'confirmado') {
    return (
      <div className="autenticacao">
        <h1>{t('Email confirmado')}</h1>
        <p>{t('Obrigado! A sua conta está pronta: já pode comprar ingressos e criar eventos.')}</p>
        <Link href="/categorias" className="botao botao--amarelo">{t('Explorar eventos')}</Link>
      </div>
    );
  }
  return (
    <div className="autenticacao">
      <h1>{t('Confirmar email')}</h1>
      <p>{t('Clique no botão para confirmar o endereço de email da sua conta.')}</p>
      {erro && <em role="alert">{erro}</em>}
      <button type="button" className="botao botao--verde botao--largo" onClick={confirmar} disabled={estado === 'a-confirmar'}>
        {estado === 'a-confirmar' ? t('A confirmar…') : t('Confirmar o meu email')}
      </button>
    </div>
  );
}
