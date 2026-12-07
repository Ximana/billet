'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useSessao } from '@/contextos/SessaoContexto';
import { ErroApi, mensagemDeErro } from '@/servicos/api';
import { emailValido, telemovelValido } from '@/utilitarios/validacao';

export function FormularioAutenticacao({ modo }: { modo: 'entrar' | 'registar' }) {
  const router = useRouter();
  const parametros = useSearchParams();
  const { entrar, registar } = useSessao();
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState('');
  const [aEnviar, setAEnviar] = useState(false);
  const registo = modo === 'registar';

  async function aoSubmeter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const nome = String(d.get('nome') ?? '').trim();
    const email = String(d.get('email') ?? '').trim();
    const contacto = String(d.get('contacto') ?? '').trim();
    const palavraPasse = String(d.get('palavraPasse') ?? '');
    const confirmacao = String(d.get('confirmacao') ?? '');

    const novos: Record<string, string> = {};
    if (registo && nome.length < 3) novos.nome = 'Indique o seu nome completo.';
    if (!emailValido(email)) novos.email = 'Email inválido.';
    if (registo && !telemovelValido(contacto)) novos.contacto = 'Contacto inválido (9 dígitos, começa por 9).';
    if (palavraPasse.length < 8) novos.palavraPasse = 'A palavra-passe deve ter pelo menos 8 caracteres.';
    if (registo && confirmacao !== palavraPasse) novos.confirmacao = 'As palavras-passe não coincidem.';
    setErros(novos);
    setErroGeral('');
    if (Object.keys(novos).length) return;

    setAEnviar(true);
    try {
      if (registo) await registar({ nome, email, contacto, palavraPasse });
      else await entrar(email, palavraPasse);
      const proximo = parametros.get('proximo');
      const destinoSeguro = proximo && proximo.startsWith('/') && !proximo.startsWith('//') ? proximo : null;
      router.push(destinoSeguro ?? (registo ? '/verificar-email?pendente=1' : '/'));
      router.refresh();
    } catch (erro) {
      if (erro instanceof ErroApi && erro.campos) setErros(erro.campos);
      setErroGeral(mensagemDeErro(erro));
    } finally {
      setAEnviar(false);
    }
  }

  const campo = (nome: string, rotulo: string, tipo = 'text', auto?: string) => (
    <label className="campo">
      <span>{rotulo}</span>
      <input name={nome} type={tipo} autoComplete={auto} aria-invalid={!!erros[nome]} />
      {erros[nome] && <em role="alert">{erros[nome]}</em>}
    </label>
  );

  return (
    <form className="autenticacao" onSubmit={aoSubmeter} noValidate>
      <h1>{registo ? 'Criar conta' : 'Entrar'}</h1>
      {registo && campo('nome', 'Nome completo', 'text', 'name')}
      {campo('email', 'Email', 'email', 'email')}
      {registo && campo('contacto', 'Contacto', 'tel', 'tel')}
      {campo('palavraPasse', 'Palavra-passe', 'password', registo ? 'new-password' : 'current-password')}
      {registo && campo('confirmacao', 'Confirmar palavra-passe', 'password', 'new-password')}
      {erroGeral && !Object.keys(erros).length && <em role="alert">{erroGeral}</em>}
      {!registo && <p className="autenticacao__troca"><Link href="/esqueci-palavra-passe">Esqueceu a palavra-passe?</Link></p>}
      <button type="submit" className="botao botao--verde botao--largo" disabled={aEnviar}>
        {aEnviar ? 'A processar…' : registo ? 'Registar' : 'Entrar'}
      </button>
      <p className="autenticacao__troca">
        {registo
          ? <>Já tem conta? <Link href="/entrar">Entrar</Link></>
          : <>Ainda não tem conta? <Link href="/registar">Registar</Link></>}
      </p>
    </form>
  );
}
