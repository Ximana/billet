'use client';

import { useState, type FormEvent } from 'react';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import { useT } from '@/i18n/cliente';

export function FormularioPerfil({ nome, contacto, idioma }: { nome: string; contacto: string; idioma: string }) {
  const t = useT();
  const [erro, setErro] = useState('');
  const [aTrabalhar, setATrabalhar] = useState(false);

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    setATrabalhar(true);
    setErro('');
    try {
      await pedirApi('/api/conta', { metodo: 'POST', corpo: { accao: 'PERFIL', ...d } });
      // Recarrega na língua escolhida, sem o prefixo actual.
      const caminho = window.location.pathname.replace(/^\/(pt-AO|pt-PT|en)(?=\/|$)/, '');
      window.location.assign(caminho || '/conta');
    } catch (err) {
      setErro(mensagemDeErro(err));
      setATrabalhar(false);
    }
  }

  return (
    <form onSubmit={guardar} className="formulario-simples">
      <label className="campo"><span>{t('Nome')}</span><input name="nome" defaultValue={nome} /></label>
      <label className="campo"><span>{t('Contacto')}</span><input name="contacto" type="tel" defaultValue={contacto} /></label>
      <label className="campo"><span>{t('Idioma')}</span>
        <select name="idioma" defaultValue={idioma}><option value="pt-AO">Português (Angola)</option><option value="pt-PT">Português (Portugal)</option><option value="en">English</option></select>
      </label>
      {erro && <em role="alert">{erro}</em>}
      <div className="compra__accoes"><button type="submit" className="botao botao--verde" disabled={aTrabalhar}>{aTrabalhar ? t('A processar…') : t('Guardar')}</button></div>
    </form>
  );
}
