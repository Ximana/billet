'use client';

import { useState, type FormEvent } from 'react';
import type { ContactoEspaco as Contacto } from '@/tipos';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import { ligacaoWhatsApp } from '@/utilitarios/formatar';

/** Contactos do proprietário e formulário de pedido de informação (só para quem tem conta confirmada). */
export function ContactoEspaco({ id, nome, contacto }: { id: string; nome: string; contacto: Contacto }) {
  const [aberto, setAberto] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState('');
  const [aEnviar, setAEnviar] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const pessoas = Number(f.get('pessoas'));
    setErro('');
    setAEnviar(true);
    try {
      await pedirApi(`/api/espacos/${id}/contacto`, {
        metodo: 'POST', corpo: { data: String(f.get('data') ?? ''), ...(pessoas > 0 && { pessoas }), mensagem: String(f.get('mensagem') ?? '') },
      });
      setEnviado(true);
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setAEnviar(false);
    }
  }

  const whatsapp = ligacaoWhatsApp(`Olá! Vi o espaço «${nome}» na Billet e gostava de saber mais (disponibilidade e preço).`, contacto.contacto);
  return (
    <div className="lugar-contacto">
      <h2>Contactar {contacto.proprietario}</h2>
      <div className="compra__accoes">
        <a className="botao botao--verde" href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        <a className="botao botao--amarelo" href={`tel:+244${contacto.contacto}`}>Ligar {contacto.contacto}</a>
        <a className="botao botao--contorno" href={`mailto:${contacto.email}?subject=${encodeURIComponent(`Espaço ${nome}`)}`}>Email</a>
      </div>
      {enviado ? (
        <p className="aviso aviso--sucesso" role="status">Pedido enviado. O proprietário vai responder directamente para o seu email.</p>
      ) : aberto ? (
        <form className="pub-form" onSubmit={enviar}>
          <div className="pub-linha">
            <label className="pub-campo"><span>Data pretendida</span><input name="data" placeholder="ex.: 20 de Dezembro" maxLength={60} /></label>
            <label className="pub-campo"><span>Nº de pessoas</span><input name="pessoas" type="number" min={1} inputMode="numeric" /></label>
          </div>
          <label className="pub-campo"><span>Mensagem</span><textarea name="mensagem" rows={4} maxLength={1000} required minLength={5} placeholder="Descreva o seu evento e o que precisa." /></label>
          {erro && <em role="alert">{erro}</em>}
          <button type="submit" className="botao botao--verde" disabled={aEnviar}>{aEnviar ? 'A enviar…' : 'Enviar pedido'}</button>
        </form>
      ) : (
        <button type="button" className="botao botao--contorno" onClick={() => setAberto(true)}>Enviar pedido de informação</button>
      )}
    </div>
  );
}
