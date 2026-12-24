'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Modal } from '@/componentes/ui/Modal';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import { useT } from '@/i18n/cliente';

interface Props { url: string; decisao: string; rotulo: string; titulo: string; aviso?: string }

/** Botão que pede um motivo antes de enviar a decisão (recusar, suspender…). */
export function BotaoDecidirComMotivo({ url, decisao, rotulo, titulo, aviso = 'O motivo será enviado por email.' }: Props) {
  const t = useT();
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState('');
  const [aTrabalhar, setATrabalhar] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const motivo = String(new FormData(e.currentTarget).get('motivo') ?? '').trim();
    if (!motivo) return setErro(t('Indique o motivo.'));
    setATrabalhar(true);
    setErro('');
    try {
      await pedirApi(url, { metodo: 'POST', corpo: { decisao, motivo } });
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
      <button type="button" className="botao botao--pequeno botao--vermelho" onClick={() => setAberto(true)}>{rotulo}</button>
      {aberto && (
        <Modal titulo={titulo} aoFechar={() => setAberto(false)}>
          <form onSubmit={enviar} className="formulario-simples">
            <p>{aviso}</p>
            <label className="campo"><span>{t('Motivo')}</span><textarea name="motivo" rows={4} maxLength={500} /></label>
            {erro && <em role="alert">{erro}</em>}
            <div className="compra__accoes">
              <button type="submit" className="botao botao--vermelho" disabled={aTrabalhar}>{aTrabalhar ? t('A enviar…') : rotulo}</button>
              <button type="button" className="botao botao--contorno" onClick={() => setAberto(false)}>{t('Cancelar')}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
