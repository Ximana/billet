'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Espaco } from '@/tipos';
import { useSessao } from '@/contextos/SessaoContexto';
import { ImagemCloudinary } from '@/componentes/ui/ImagemCloudinary';
import { ErroApi, mensagemDeErro, pedirApi } from '@/servicos/api';
import { comprimirImagem } from '@/utilitarios/comprimirImagem';
import { COMODIDADES, MAX_IMAGENS_ESPACO, PRECO_MINIMO_ESPACO, PROVINCIAS, TIPOS_ESPACO } from '@/utilitarios/espacos';
import { emailValido, telemovelValido } from '@/utilitarios/validacao';
import { AvisoCondicoes } from '@/componentes/legal/AceitarTermos';
import { useT } from '@/i18n/cliente';

const VAZIO = { nome: '', tipo: '', descricao: '', provincia: '', cidade: '', endereco: '', capacidade: '', preco: '', contacto: '', email: '' };

/** Cadastro e edição de um espaço para eventos. */
export function FormularioEspaco({ espaco }: { espaco?: Espaco }) {
  const tr = useT();
  const router = useRouter();
  const { utilizador } = useSessao();
  const [campos, setCampos] = useState(espaco
    ? { ...VAZIO, nome: espaco.nome, tipo: espaco.tipo, descricao: espaco.descricao, provincia: espaco.provincia, cidade: espaco.cidade, endereco: espaco.endereco, capacidade: String(espaco.capacidade), preco: espaco.preco ? String(espaco.preco) : '' }
    : VAZIO);
  const [comodidades, setComodidades] = useState<string[]>(espaco?.comodidades ?? []);
  const [mantidas, setMantidas] = useState<string[]>(espaco?.imagens ?? []);
  const [novas, setNovas] = useState<File[]>([]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState('');
  const [aEnviar, setAEnviar] = useState(false);

  useEffect(() => {
    if (utilizador && !espaco) setCampos((c) => ({ ...c, email: c.email || utilizador.email, contacto: c.contacto || (utilizador.contacto ?? '') }));
  }, [utilizador, espaco]);
  const previas = useMemo(() => novas.map((f) => URL.createObjectURL(f)), [novas]);
  useEffect(() => () => previas.forEach((u) => URL.revokeObjectURL(u)), [previas]);

  const definir = (k: keyof typeof VAZIO) => (e: { target: { value: string } }) => setCampos((c) => ({ ...c, [k]: e.target.value }));
  const total = mantidas.length + novas.length;

  function acrescentar(lista: FileList | null) {
    if (!lista) return;
    const todas = [...novas, ...Array.from(lista)].slice(0, MAX_IMAGENS_ESPACO - mantidas.length);
    setNovas(todas);
  }

  function validar() {
    const e: Record<string, string> = {};
    if (campos.nome.trim().length < 3) e.nome = tr('Indique o nome do espaço.');
    if (!campos.tipo) e.tipo = tr('Escolha o tipo de espaço.');
    if (campos.descricao.trim().length < 20) e.descricao = tr('Descreva o espaço (pelo menos 20 caracteres).');
    if (!campos.provincia) e.provincia = tr('Escolha a província.');
    if (campos.cidade.trim().length < 2) e.cidade = tr('Indique a cidade ou município.');
    if (campos.endereco.trim().length < 3) e.endereco = tr('Indique a morada.');
    if (!(Number(campos.capacidade) >= 1)) e.capacidade = tr('Indique a capacidade (nº de pessoas).');
    if (campos.preco && !(Number(campos.preco) >= PRECO_MINIMO_ESPACO)) e.preco = tr('Preço inválido. Deixe em branco para «sob consulta».');
    if (!telemovelValido(campos.contacto)) e.contacto = tr('Contacto inválido (9 dígitos, começa por 9).');
    if (!emailValido(campos.email)) e.email = tr('Email inválido.');
    if (total < 1) e.imagens = tr('Adicione pelo menos uma foto do espaço.');
    setErros(e);
    return Object.keys(e).length === 0;
  }

  async function aoSubmeter(ev: FormEvent) {
    ev.preventDefault();
    setErroGeral('');
    if (!validar()) return;
    const corpo = new FormData();
    corpo.append('dados', JSON.stringify({
      ...campos, capacidade: Number(campos.capacidade), preco: campos.preco ? Number(campos.preco) : null,
      contacto: campos.contacto.replace(/\s/g, ''), comodidades, ...(espaco && { imagensManter: mantidas }),
    }));
    setAEnviar(true);
    try {
      for (const f of novas) corpo.append('imagens', await comprimirImagem(f));
      await pedirApi(espaco ? `/api/espacos/${espaco.id}` : '/api/espacos', { metodo: 'POST', corpo });
      router.push('/lugares/meus');
      router.refresh();
    } catch (e) {
      if (e instanceof ErroApi && e.campos) setErros(e.campos);
      setErroGeral(mensagemDeErro(e));
      setAEnviar(false);
    }
  }

  const campo = (k: keyof typeof VAZIO, rotulo: string, extra: { tipo?: string; ajuda?: string; modo?: 'tel' | 'email' | 'numeric' } = {}) => (
    <label className="pub-campo">
      <span>{rotulo}</span>
      <input type={extra.tipo ?? 'text'} inputMode={extra.modo} value={campos[k]} onChange={definir(k)} aria-invalid={!!erros[k]} />
      {extra.ajuda && <small>{extra.ajuda}</small>}
      {erros[k] && <em role="alert">{erros[k]}</em>}
    </label>
  );

  return (
    <form className="pub-form" onSubmit={aoSubmeter} noValidate>
      <fieldset>
        <legend>{tr('1. O espaço')}</legend>
        {campo('nome', tr('Nome do espaço'))}
        <label className="pub-campo">
          <span>{tr('Tipo de espaço')}</span>
          <select value={campos.tipo} onChange={definir('tipo')} aria-invalid={!!erros.tipo}>
            <option value="">{tr('Escolha…')}</option>
            {TIPOS_ESPACO.map((x) => <option key={x} value={x}>{tr(x)}</option>)}
          </select>
          {erros.tipo && <em role="alert">{erros.tipo}</em>}
        </label>
        <label className="pub-campo">
          <span>{tr('Descrição')}</span>
          <textarea rows={5} value={campos.descricao} onChange={definir('descricao')} maxLength={3000} aria-invalid={!!erros.descricao} />
          {erros.descricao && <em role="alert">{erros.descricao}</em>}
        </label>
        <div className="pub-linha">
          {campo('capacidade', tr('Capacidade (pessoas)'), { tipo: 'number', modo: 'numeric' })}
          {campo('preco', tr('Preço a partir de (Kz por dia)'), { tipo: 'number', modo: 'numeric', ajuda: tr('Deixe em branco para «sob consulta».') })}
        </div>
        <fieldset className="lugar-comodidades">
          <legend>{tr('Comodidades')}</legend>
          {COMODIDADES.map((c) => (
            <label key={c}><input type="checkbox" checked={comodidades.includes(c)} onChange={(e) => setComodidades((l) => e.target.checked ? [...l, c] : l.filter((x) => x !== c))} /> {tr(c)}</label>
          ))}
        </fieldset>
      </fieldset>

      <fieldset>
        <legend>{tr('2. Localização')}</legend>
        <div className="pub-linha">
          <label className="pub-campo">
            <span>{tr('Província')}</span>
            <select value={campos.provincia} onChange={definir('provincia')} aria-invalid={!!erros.provincia}>
              <option value="">{tr('Escolha…')}</option>
              {PROVINCIAS.map((p) => <option key={p}>{p}</option>)}
            </select>
            {erros.provincia && <em role="alert">{erros.provincia}</em>}
          </label>
          {campo('cidade', tr('Cidade / município'))}
        </div>
        {campo('endereco', tr('Morada'), { ajuda: tr('Rua, bairro e um ponto de referência.') })}
      </fieldset>

      <fieldset>
        <legend>{tr('3. Fotos (até {MAX_IMAGENS_ESPACO}; a primeira é a capa)', { MAX_IMAGENS_ESPACO })}</legend>
        <div className="lugar-fotos">
          {mantidas.map((u, i) => (
            <figure key={u}>
              <ImagemCloudinary src={u} alt={tr('Foto {n}', { n: i + 1 })} width={160} height={120} sizes="160px" proporcao="4:3" />
              <button type="button" onClick={() => setMantidas((l) => l.filter((x) => x !== u))} aria-label={tr('Remover foto {n}', { n: i + 1 })}>×</button>
            </figure>
          ))}
          {previas.map((u, i) => (
            <figure key={u}>
              {/* eslint-disable-next-line @next/next/no-img-element -- pré-visualização local (blob:) */}
              <img src={u} alt={tr('Nova foto {n}', { n: i + 1 })} width={160} height={120} />
              <button type="button" onClick={() => setNovas((l) => l.filter((_, j) => j !== i))} aria-label={tr('Remover nova foto {n}', { n: i + 1 })}>×</button>
            </figure>
          ))}
        </div>
        {total < MAX_IMAGENS_ESPACO && (
          <label className="pub-ficheiro">
            <span>{tr('Adicionar fotos')}</span>
            <input type="file" accept="image/*" multiple onChange={(e) => { acrescentar(e.target.files); e.target.value = ''; }} />
          </label>
        )}
        {erros.imagens && <em role="alert">{erros.imagens}</em>}
      </fieldset>

      <fieldset>
        <legend>{tr('4. Contacto para reservas')}</legend>
        <div className="pub-linha">
          {campo('contacto', tr('Telemóvel / WhatsApp'), { tipo: 'tel', modo: 'tel' })}
          {campo('email', 'Email', { tipo: 'email', modo: 'email' })}
        </div>
        <small>{tr('Só utilizadores com conta confirmada vêem estes contactos.')}</small>
      </fieldset>

      {erroGeral && <em role="alert">{erroGeral}</em>}
      <AvisoCondicoes documento="espacos" />
      <button type="submit" className="botao botao--verde botao--largo" disabled={aEnviar}>
        {aEnviar ? tr('A guardar…') : espaco ? tr('Guardar alterações') : tr('Submeter para aprovação')}
      </button>
      {!espaco && <small>{tr('A nossa equipa revê cada espaço antes de o publicar. Avisamos por email.')}</small>}
    </form>
  );
}
