'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { InfluenciadorPerfil } from '@/tipos';
import { ErroApi, mensagemDeErro, pedirApi } from '@/servicos/api';
import { comprimirImagem } from '@/utilitarios/comprimirImagem';
import { formatarKz } from '@/utilitarios/formatar';
import { CACHE_MINIMO, COMISSAO_PERCENTAGEM } from '@/utilitarios/publicidade';
import { useIdioma, useT } from '@/i18n/cliente';
import { AvisoCondicoes } from '@/componentes/legal/AceitarTermos';

export function FormularioInfluenciador({ perfil }: { perfil: InfluenciadorPerfil | null }) {
  const idioma = useIdioma(); const t = useT();
  const router = useRouter();
  const [c, setC] = useState({
    nomeArtistico: perfil?.nomeArtistico ?? '', nicho: perfil?.nicho ?? '', cidade: perfil?.cidade ?? '', descricao: perfil?.descricao ?? '',
    seguidores: perfil ? String(perfil.seguidores) : '', instagram: perfil?.instagram ?? '', tiktok: perfil?.tiktok ?? '', youtube: perfil?.youtube ?? '',
    facebook: perfil?.facebook ?? '', cacheBase: perfil ? String(perfil.cacheBase) : '',
  });
  const [foto, setFoto] = useState<File | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState('');
  const [guardado, setGuardado] = useState(false);
  const [aEnviar, setAEnviar] = useState(false);

  const definir = (k: keyof typeof c) => (e: { target: { value: string } }) => { setGuardado(false); setC((x) => ({ ...x, [k]: e.target.value })); };

  async function aoSubmeter(ev: FormEvent) {
    ev.preventDefault();
    setErroGeral('');
    const e: Record<string, string> = {};
    if (c.nomeArtistico.trim().length < 2) e.nomeArtistico = t('Indique o seu nome artístico.');
    if (c.nicho.trim().length < 2) e.nicho = t('Indique o seu nicho.');
    if (c.cidade.trim().length < 2) e.cidade = t('Indique a cidade.');
    if (c.descricao.trim().length < 20) e.descricao = t('Escreva uma apresentação (pelo menos 20 caracteres).');
    if (!(Number(c.seguidores) >= 100)) e.seguidores = t('Indique o número total de seguidores (mínimo 100).');
    if (!(c.instagram.trim() || c.tiktok.trim() || c.youtube.trim() || c.facebook.trim())) e.instagram = t('Indique pelo menos uma rede social.');
    if (!(Number(c.cacheBase) >= CACHE_MINIMO)) e.cacheBase = t('O cachê mínimo é {valor}.', { valor: formatarKz(CACHE_MINIMO, idioma) });
    setErros(e);
    if (Object.keys(e).length) return;

    const corpo = new FormData();
    corpo.append('dados', JSON.stringify({ ...c, seguidores: Number(c.seguidores), cacheBase: Number(c.cacheBase) }));
    setAEnviar(true);
    try {
      if (foto) corpo.append('foto', await comprimirImagem(foto));
      await pedirApi('/api/influenciadores/eu', { metodo: 'POST', corpo });
      setGuardado(true);
      router.refresh();
    } catch (err) {
      if (err instanceof ErroApi && err.campos) setErros(err.campos);
      setErroGeral(mensagemDeErro(err));
    } finally {
      setAEnviar(false);
    }
  }

  const campo = (k: keyof typeof c, rotulo: string, tipo = 'text', ajuda?: string) => (
    <label className="pub-campo">
      <span>{rotulo}</span>
      <input type={tipo} inputMode={tipo === 'number' ? 'numeric' : undefined} value={c[k]} onChange={definir(k)} aria-invalid={!!erros[k]} />
      {ajuda && <small>{ajuda}</small>}
      {erros[k] && <em role="alert">{erros[k]}</em>}
    </label>
  );

  return (
    <form className="pub-form" onSubmit={aoSubmeter} noValidate>
      <fieldset>
        <legend>{perfil ? t('Editar o meu perfil') : t('Cadastrar como influenciador')}</legend>
        {campo('nomeArtistico', t('Nome artístico'))}
        <div className="pub-linha">{campo('nicho', t('Nicho'), 'text', t('Ex.: música, humor, moda, desporto'))}{campo('cidade', t('Cidade'))}</div>
        <label className="pub-campo">
          <span>{t('Apresentação')}</span>
          <textarea rows={4} value={c.descricao} onChange={definir('descricao')} maxLength={800} aria-invalid={!!erros.descricao} />
          {erros.descricao && <em role="alert">{erros.descricao}</em>}
        </label>
        {campo('seguidores', t('Total de seguidores'), 'number')}
        <div className="pub-linha">{campo('instagram', 'Instagram', 'text', '@utilizador')}{campo('tiktok', 'TikTok', 'text', '@utilizador')}</div>
        <div className="pub-linha">{campo('youtube', 'YouTube', 'text', '@canal')}{campo('facebook', 'Facebook', 'text', t('nome da página'))}</div>
        {campo('cacheBase', t('Cachê de referência por campanha (Kz)'), 'number',
          t('Ponto de partida da negociação. A Billet retém {COMISSAO_PERCENTAGEM}% do valor acordado; o resto é seu.', { COMISSAO_PERCENTAGEM }))}
        <label className="pub-ficheiro">
          <span>{foto ? t('Foto: {name}', { name: foto.name }) : perfil?.foto ? t('Trocar a foto') : t('Foto de perfil (opcional)')}</span>
          <input type="file" accept="image/*" onChange={(e) => { setGuardado(false); setFoto(e.target.files?.[0] ?? null); }} />
        </label>
        {erros.foto && <em role="alert">{erros.foto}</em>}
      </fieldset>
      {erroGeral && <em role="alert">{erroGeral}</em>}
      {guardado && <p className="pub-sucesso" role="status">{perfil ? t('Perfil guardado.') : t('Cadastro enviado! Vamos analisar o seu perfil e avisamos por email.')}</p>}
      <AvisoCondicoes documento="influenciadores" />
      <button type="submit" className="botao botao--verde" disabled={aEnviar}>{aEnviar ? t('A guardar…') : perfil ? t('Guardar') : t('Enviar cadastro')}</button>
    </form>
  );
}
