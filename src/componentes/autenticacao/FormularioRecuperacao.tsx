'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { ErroApi, mensagemDeErro, pedirApi } from '@/servicos/api';
import { emailValido } from '@/utilitarios/validacao';
import { useT } from '@/i18n/cliente';

type Props = { modo: 'pedir' } | { modo: 'redefinir'; token: string };

export function FormularioRecuperacao(props: Props) {
  const t = useT();
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState('');
  const [concluido, setConcluido] = useState(false);
  const [aEnviar, setAEnviar] = useState(false);
  const redefinir = props.modo === 'redefinir';

  async function aoSubmeter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const novos: Record<string, string> = {};
    const email = String(d.get('email') ?? '').trim();
    const palavraPasse = String(d.get('palavraPasse') ?? '');
    if (!redefinir && !emailValido(email)) novos.email = t('Email inválido.');
    if (redefinir && palavraPasse.length < 8) novos.palavraPasse = t('A palavra-passe deve ter pelo menos 8 caracteres.');
    if (redefinir && palavraPasse !== String(d.get('confirmacao') ?? '')) novos.confirmacao = t('As palavras-passe não coincidem.');
    setErros(novos);
    setErroGeral('');
    if (Object.keys(novos).length) return;

    setAEnviar(true);
    try {
      if (props.modo === 'redefinir') {
        await pedirApi('/api/auth/redefinir-palavra-passe', { metodo: 'POST', corpo: { token: props.token, palavraPasse } });
      } else {
        await pedirApi('/api/auth/esqueci-palavra-passe', { metodo: 'POST', corpo: { email } });
      }
      setConcluido(true);
    } catch (erro) {
      if (erro instanceof ErroApi && erro.campos) setErros(erro.campos);
      setErroGeral(mensagemDeErro(erro));
    } finally {
      setAEnviar(false);
    }
  }

  if (concluido) {
    return (
      <div className="autenticacao">
        <h1>{redefinir ? t('Palavra-passe alterada') : t('Verifique o seu email')}</h1>
        <p>
          {redefinir
            ? t('Já pode entrar com a nova palavra-passe. As sessões abertas noutros dispositivos foram terminadas.')
            : t('Se existir uma conta com esse email, enviámos-lhe uma ligação para escolher uma nova palavra-passe. A ligação é válida durante 1 hora.')}
        </p>
        {redefinir && <Link href="/entrar" className="botao botao--amarelo">{t('Entrar')}</Link>}
      </div>
    );
  }

  const campo = (nome: string, rotulo: string, tipo: string, auto: string) => (
    <label className="campo">
      <span>{rotulo}</span>
      <input name={nome} type={tipo} autoComplete={auto} aria-invalid={!!erros[nome]} />
      {erros[nome] && <em role="alert">{erros[nome]}</em>}
    </label>
  );

  return (
    <form className="autenticacao" onSubmit={aoSubmeter} noValidate>
      <h1>{redefinir ? t('Nova palavra-passe') : t('Recuperar palavra-passe')}</h1>
      {!redefinir && <p>{t('Indique o email da sua conta e enviamos-lhe uma ligação para a redefinir.')}</p>}
      {redefinir ? (<>{campo('palavraPasse', t('Nova palavra-passe'), 'password', 'new-password')}{campo('confirmacao', t('Confirmar palavra-passe'), 'password', 'new-password')}</>) : campo('email', 'Email', 'email', 'email')}
      {erroGeral && !Object.keys(erros).length && <em role="alert">{erroGeral}</em>}
      {erros.token && <em role="alert">{erros.token}</em>}
      <button type="submit" className="botao botao--verde botao--largo" disabled={aEnviar}>
        {aEnviar ? t('A enviar…') : redefinir ? t('Guardar') : t('Enviar ligação')}
      </button>
      <p className="autenticacao__troca"><Link href="/entrar">{t('Voltar a entrar')}</Link></p>
    </form>
  );
}
