'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useSessao } from '@/contextos/SessaoContexto';
import { ErroApi, mensagemDeErro } from '@/servicos/api';
import { emailValido, telemovelValido } from '@/utilitarios/validacao';
import { useT } from '@/i18n/cliente';
import { AceitarTermos } from '@/componentes/legal/AceitarTermos';

export function FormularioAutenticacao({ modo }: { modo: 'entrar' | 'registar' }) {
  const t = useT();
  const router = useRouter();
  const parametros = useSearchParams();
  const { entrar, registar } = useSessao();
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState('');
  const [aEnviar, setAEnviar] = useState(false);
  const [pedeCodigo, setPedeCodigo] = useState(false);
  const registo = modo === 'registar';
  const [aceita, setAceita] = useState(false);

  async function aoSubmeter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const nome = String(d.get('nome') ?? '').trim();
    const email = String(d.get('email') ?? '').trim();
    const contacto = String(d.get('contacto') ?? '').trim();
    const palavraPasse = String(d.get('palavraPasse') ?? '');
    const confirmacao = String(d.get('confirmacao') ?? '');

    const novos: Record<string, string> = {};
    if (registo && nome.length < 3) novos.nome = t('Indique o seu nome completo.');
    if (!emailValido(email)) novos.email = t('Email inválido.');
    if (registo && !telemovelValido(contacto)) novos.contacto = t('Contacto inválido (9 dígitos, começa por 9).');
    if (palavraPasse.length < 8) novos.palavraPasse = t('A palavra-passe deve ter pelo menos 8 caracteres.');
    if (registo && confirmacao !== palavraPasse) novos.confirmacao = t('As palavras-passe não coincidem.');
    if (registo && !aceita) novos.aceitaTermos = t('Tem de aceitar os termos para continuar.');
    setErros(novos);
    setErroGeral('');
    if (Object.keys(novos).length) return;

    setAEnviar(true);
    try {
      if (registo) await registar({ nome, email, contacto, palavraPasse, aceitaTermos: true });
      else {
        const codigo = String(d.get('codigo') ?? '').trim();
        const r = await entrar(email, palavraPasse, codigo || undefined);
        if (r.precisaCodigo) {
          setPedeCodigo(true);
          return;
        }
      }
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
      <h1>{registo ? t('Criar conta') : t('Entrar')}</h1>
      {registo && campo('nome', t('Nome completo'), 'text', 'name')}
      {campo('email', 'Email', 'email', 'email')}
      {registo && campo('contacto', t('Contacto'), 'tel', 'tel')}
      {campo('palavraPasse', t('Palavra-passe'), 'password', registo ? 'new-password' : 'current-password')}
      {registo && campo('confirmacao', t('Confirmar palavra-passe'), 'password', 'new-password')}
      {registo && <AceitarTermos marcado={aceita} aoMudar={setAceita} erro={erros.aceitaTermos} />}
      {pedeCodigo && <p className="aviso" role="status">{t('Enviámos um código de 6 dígitos para o seu email.')}</p>}
      {pedeCodigo && campo('codigo', t('Código de acesso'), 'text', 'one-time-code')}
      {erroGeral && !Object.keys(erros).length && <em role="alert">{erroGeral}</em>}
      {!registo && <p className="autenticacao__troca"><Link href="/esqueci-palavra-passe">{t('Esqueceu a palavra-passe?')}</Link></p>}
      <button type="submit" className="botao botao--verde botao--largo" disabled={aEnviar}>
        {aEnviar ? t('A processar…') : registo ? t('Registar') : t('Entrar')}
      </button>
      <p className="autenticacao__troca">
        {registo
          ? <>{t('Já tem conta?')}{' '}<Link href="/entrar">{t('Entrar')}</Link></>
          : <>{t('Ainda não tem conta?')}{' '}<Link href="/registar">{t('Registar')}</Link></>}
      </p>
    </form>
  );
}
