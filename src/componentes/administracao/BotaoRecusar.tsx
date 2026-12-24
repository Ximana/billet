'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Modal } from '@/componentes/ui/Modal';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import { useT } from '@/i18n/cliente';

export function BotaoRecusar({ slug, titulo }: { slug: string; titulo: string }) {
  const t = useT();
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState('');
  const [aTrabalhar, setATrabalhar] = useState(false);

  async function recusar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const motivo = String(new FormData(e.currentTarget).get('motivo') ?? '').trim();
    if (!motivo) return setErro(t('Indique o motivo da recusa.'));
    setATrabalhar(true);
    setErro('');
    try {
      await pedirApi(`/api/admin/eventos/${slug}/decisao`, { metodo: 'POST', corpo: { decisao: 'RECUSADO', motivo } });
      setAberto(false);
      router.refresh();
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setATrabalhar(false);
    }
  }

  return (
    <>
      <button type="button" className="botao botao--pequeno botao--vermelho" onClick={() => setAberto(true)}>{t('Recusar')}</button>
      {aberto && (
        <Modal titulo={t('Recusar «{titulo}»', { titulo })} aoFechar={() => setAberto(false)}>
          <form onSubmit={recusar} className="formulario-simples">
            <p>{t('O motivo será enviado por email ao organizador.')}</p>
            <label className="campo"><span>{t('Motivo')}</span><textarea name="motivo" rows={4} maxLength={500} /></label>
            {erro && <em role="alert">{erro}</em>}
            <div className="compra__accoes">
              <button type="submit" className="botao botao--vermelho" disabled={aTrabalhar}>{aTrabalhar ? t('A enviar…') : t('Recusar evento')}</button>
              <button type="button" className="botao botao--contorno" onClick={() => setAberto(false)}>{t('Cancelar')}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
