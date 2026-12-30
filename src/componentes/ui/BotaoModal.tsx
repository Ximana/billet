'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Modal } from './Modal';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import { useT } from '@/i18n/cliente';

export interface CampoModal {
  nome: string;
  rotulo: string;
  tipo?: 'text' | 'email' | 'password' | 'textarea' | 'checkbox';
  valor?: string;
}

interface Props {
  url: string;
  rotulo: string;
  titulo: string;
  texto?: string;
  campos?: CampoModal[];
  /** Valores fixos enviados juntamente com os campos. */
  extra?: Record<string, unknown>;
  classe?: string;
  confirmar?: string;
  /** Mensagem mostrada no fim em vez de fechar logo. */
  sucesso?: string;
  /** Para onde ir depois de concluir (por omissão, actualiza a página). */
  destino?: string;
}

/** Botão que abre um formulário curto e envia-o em JSON para a API. */
export function BotaoModal({ url, rotulo, titulo, texto, campos = [], extra, classe = 'botao--verde', confirmar, sucesso, destino }: Props) {
  const t = useT();
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [feito, setFeito] = useState(false);
  const [erro, setErro] = useState('');
  const [aTrabalhar, setATrabalhar] = useState(false);
  const fechar = () => { setAberto(false); setErro(''); if (feito) { setFeito(false); router.refresh(); } };

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const corpo: Record<string, unknown> = { ...extra };
    for (const c of campos) corpo[c.nome] = c.tipo === 'checkbox' ? dados.get(c.nome) === 'on' : String(dados.get(c.nome) ?? '').trim();
    setATrabalhar(true);
    setErro('');
    try {
      await pedirApi(url, { metodo: 'POST', corpo });
      if (destino) window.location.assign(destino);
      else if (sucesso) setFeito(true);
      else { setAberto(false); router.refresh(); }
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setATrabalhar(false);
    }
  }

  return (
    <>
      <button type="button" className={`botao botao--pequeno ${classe}`} onClick={() => setAberto(true)}>{rotulo}</button>
      {aberto && (
        <Modal titulo={titulo} aoFechar={fechar}>
          {feito ? (
            <>
              <p role="status">{sucesso}</p>
              <div className="compra__accoes"><button type="button" className="botao botao--verde" onClick={fechar}>{t('Fechar')}</button></div>
            </>
          ) : (
            <form onSubmit={enviar} className="formulario-simples">
              {texto && <p>{texto}</p>}
              {campos.map((c) => (
                <label key={c.nome} className={c.tipo === 'checkbox' ? 'campo campo--caixa' : 'campo'}>
                  <span>{c.rotulo}</span>
                  {c.tipo === 'textarea'
                    ? <textarea name={c.nome} rows={3} maxLength={500} defaultValue={c.valor} />
                    : <input name={c.nome} type={c.tipo ?? 'text'} defaultValue={c.valor} autoComplete={c.tipo === 'password' ? 'current-password' : 'off'} />}
                </label>
              ))}
              {erro && <em role="alert">{erro}</em>}
              <div className="compra__accoes">
                <button type="submit" className={`botao ${classe}`} disabled={aTrabalhar}>{aTrabalhar ? t('A processar…') : confirmar ?? rotulo}</button>
                <button type="button" className="botao botao--contorno" onClick={fechar}>{t('Voltar')}</button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
