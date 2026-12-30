'use client';

import { useState, type FormEvent } from 'react';
import { ErroApi, mensagemDeErro, pedirApi } from '@/servicos/api';
import { useT } from '@/i18n/cliente';

export function FormularioContacto() {
  const t = useT();
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erro, setErro] = useState('');
  const [aEnviar, setAEnviar] = useState(false);
  const [enviado, setEnviado] = useState(false);

  async function submeter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const corpo = Object.fromEntries(new FormData(e.currentTarget));
    setErros({});
    setErro('');
    setAEnviar(true);
    try {
      await pedirApi('/api/contacto', { metodo: 'POST', corpo });
      setEnviado(true);
    } catch (x) {
      if (x instanceof ErroApi && x.campos) setErros(x.campos);
      else setErro(mensagemDeErro(x));
    } finally {
      setAEnviar(false);
    }
  }

  if (enviado) return <p className="aviso" role="status">{t('Mensagem enviada. Respondemos por email.')}</p>;

  const campo = (nome: string, rotulo: string, tipo = 'text') => (
    <label className="campo">
      <span>{rotulo}</span>
      <input name={nome} type={tipo} aria-invalid={!!erros[nome]} />
      {erros[nome] && <em role="alert">{erros[nome]}</em>}
    </label>
  );

  return (
    <form className="legal__formulario" onSubmit={submeter} noValidate>
      {campo('nome', t('Nome completo'))}
      {campo('email', 'Email', 'email')}
      {campo('assunto', t('Assunto'))}
      <label className="campo">
        <span>{t('Mensagem')}</span>
        <textarea name="mensagem" rows={5} maxLength={3000} aria-invalid={!!erros.mensagem} />
        {erros.mensagem && <em role="alert">{erros.mensagem}</em>}
      </label>
      {erro && <em role="alert">{erro}</em>}
      <button type="submit" className="botao botao--verde" disabled={aEnviar}>{aEnviar ? t('A enviar…') : t('Enviar')}</button>
    </form>
  );
}
