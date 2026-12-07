'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import type { Categoria } from '@/tipos';
import { IconeDescarregar } from '@/componentes/ui/Icones';
import { comprimirImagem } from '@/utilitarios/comprimirImagem';
import { emailValido, ibanValido, telemovelValido } from '@/utilitarios/validacao';
import { useSessao } from '@/contextos/SessaoContexto';
import { ErroApi, mensagemDeErro, pedirApi } from '@/servicos/api';

interface LinhaIngresso { nome: string; lugares: string; preco: string }

const INICIAL = {
  organizador: '', nome: '', local: '', dataInicio: '', dataFim: '', horaInicio: '', horaFim: '',
  categoria: '', formato: '', palavrasChave: '', contacto: '', email: '', descricao: '', iban: '',
};
const INGRESSOS_INICIAIS: LinhaIngresso[] = [
  { nome: 'Normal', lugares: '', preco: '' },
  { nome: 'VIP', lugares: '', preco: '' },
];

export function FormularioCriarEvento({ categorias }: { categorias: Categoria[] }) {
  const { utilizador } = useSessao();
  const [campos, setCampos] = useState(INICIAL);
  const [ingressos, setIngressos] = useState<LinhaIngresso[]>(INGRESSOS_INICIAIS);
  const [principal, setPrincipal] = useState<File | null>(null);
  const [previa, setPrevia] = useState<string | null>(null);
  const [galeria, setGaleria] = useState<File[]>([]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [submetido, setSubmetido] = useState(false);
  const [aEnviar, setAEnviar] = useState(false);
  const [erroGeral, setErroGeral] = useState('');
  const [dataAberta, setDataAberta] = useState(false);

  useEffect(() => {
    if (!principal) return setPrevia(null);
    const url = URL.createObjectURL(principal);
    setPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [principal]);

  useEffect(() => {
    if (utilizador) setCampos((c) => ({ ...c, email: c.email || utilizador.email, contacto: c.contacto || (utilizador.contacto ?? '') }));
  }, [utilizador]);

  const resumoData = campos.dataInicio
    ? `${campos.dataInicio.split('-').reverse().join('/')}${campos.horaInicio ? ` · ${campos.horaInicio}` : ''}`
    : '';

  const definir = (nome: keyof typeof INICIAL) => (e: { target: { value: string } }) =>
    setCampos((c) => ({ ...c, [nome]: e.target.value }));

  const definirIngresso = (i: number, parte: keyof LinhaIngresso, valor: string) =>
    setIngressos((l) => l.map((x, k) => (k === i ? { ...x, [parte]: valor } : x)));

  function escolherGaleria(ficheiros: FileList | null) {
    const lista = Array.from(ficheiros ?? []);
    const fotos = lista.filter((f) => f.type.startsWith('image/')).slice(0, 5);
    const videos = lista.filter((f) => f.type.startsWith('video/')).slice(0, 2);
    setGaleria([...fotos, ...videos]);
  }

  function validar() {
    const e: Record<string, string> = {};
    if (!campos.organizador.trim()) e.organizador = 'Indique o organizador.';
    if (!campos.nome.trim()) e.nome = 'Indique o nome do evento.';
    if (!campos.local.trim()) e.local = 'Indique o local.';
    if (!campos.dataInicio) e.dataInicio = 'Indique a data de início.';
    if (campos.dataFim && campos.dataFim < campos.dataInicio) e.dataFim = 'A data final não pode ser anterior à inicial.';
    if (!campos.horaInicio || !campos.horaFim) e.hora = 'Indique o horário.';
    if (!campos.categoria) e.categoria = 'Escolha uma categoria.';
    if (!campos.formato) e.formato = 'Escolha o formato.';
    if (!telemovelValido(campos.contacto)) e.contacto = 'Contacto inválido (9 dígitos, começa por 9).';
    if (!emailValido(campos.email)) e.email = 'Email inválido.';
    if (!ibanValido(campos.iban)) e.iban = 'IBAN inválido (AO06 seguido de 21 dígitos).';
    if (!campos.descricao.trim()) e.descricao = 'Descreva o evento.';
    if (!principal) e.imagem = 'Adicione a imagem principal.';
    const validos = ingressos.filter((i) => i.nome.trim() && Number(i.lugares) > 0 && Number(i.preco) >= 0 && i.preco !== '');
    if (validos.length === 0 || validos.length !== ingressos.length) e.ingressos = 'Preencha nome, lugares e preço de todos os tipos de ingresso.';
    setErros(e);
    return Object.keys(e).length === 0;
  }

  async function aoSubmeter(ev: FormEvent) {
    ev.preventDefault();
    setErroGeral('');
    if (!validar()) return;

    const { organizador, nome, local, dataInicio, dataFim, horaInicio, horaFim, categoria, formato, palavrasChave, contacto, email, descricao, iban } = campos;
    const corpo = new FormData();
    corpo.append('dados', JSON.stringify({
      organizador, nome, local, dataInicio, dataFim, horaInicio, horaFim, categoria, formato, palavrasChave, contacto, email, descricao, iban,
      ingressos: ingressos.map((i) => ({ nome: i.nome, lugares: Number(i.lugares), preco: Number(i.preco) })),
    }));

    setAEnviar(true);
    try {
      // Reduz as fotos no telemóvel antes de enviar: poupa dados e acelera o envio em redes lentas.
      const [principalLeve, ...galeriaLeve] = await Promise.all([principal, ...galeria].map((f) => (f ? comprimirImagem(f) : f)));
      if (principalLeve) corpo.append('principal', principalLeve);
      galeriaLeve.forEach((f) => f && corpo.append('galeria', f));
      await pedirApi('/api/eventos', { metodo: 'POST', corpo });
      setSubmetido(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (erro) {
      if (erro instanceof ErroApi && erro.campos) setErros(erro.campos);
      setErroGeral(mensagemDeErro(erro));
    } finally {
      setAEnviar(false);
    }
  }

  function descartar() {
    if (!window.confirm('Descartar este evento? Os dados preenchidos serão perdidos.')) return;
    setCampos({ ...INICIAL, email: utilizador?.email ?? '', contacto: utilizador?.contacto ?? '' });
    setIngressos(INGRESSOS_INICIAIS);
    setPrincipal(null);
    setGaleria([]);
    setErros({});
  }

  if (submetido) {
    return (
      <div className="confirmacao">
        <h2>Evento submetido</h2>
        <p>O evento «{campos.nome}» foi enviado para aprovação. Receberá um email em {campos.email} assim que for publicado.</p>
        <div className="compra__accoes">
          <Link href="/vender/gerir" className="botao botao--amarelo">Gerir eventos</Link>
          <button type="button" className="botao botao--verde" onClick={() => { setSubmetido(false); descartarSemPergunta(); }}>Criar outro evento</button>
        </div>
      </div>
    );
  }

  function descartarSemPergunta() {
    setCampos(INICIAL); setIngressos(INGRESSOS_INICIAIS); setPrincipal(null); setGaleria([]); setErros({});
  }

  const Campo = ({ nome, rotulo, tipo = 'text', erro = erros[nome], classe = '', ...resto }: { nome: keyof typeof INICIAL; rotulo: string; tipo?: string; erro?: string; classe?: string; inputMode?: 'tel' | 'email' }) => (
    <label className={`campo ${classe}`.trim()}>
      <span>{rotulo}</span>
      <input type={tipo} value={campos[nome]} onChange={definir(nome)} aria-invalid={!!erro} placeholder={rotulo} {...resto} />
      {erro && <em role="alert">{erro}</em>}
    </label>
  );

  return (
    <form className="formulario-evento" onSubmit={aoSubmeter} noValidate>
      <div className="formulario-evento__coluna">
        {Campo({ nome: 'organizador', rotulo: 'Organizador' })}
        {Campo({ nome: 'nome', rotulo: 'Nome do evento' })}
        {Campo({ nome: 'local', rotulo: 'Local' })}

        <div className="linha">
          <div className="campo-data" data-invalido={erros.dataInicio || erros.dataFim || erros.hora ? '' : undefined}>
            <button type="button" className="campo-data__botao" aria-expanded={dataAberta} onClick={() => setDataAberta((a) => !a)}>
              {resumoData || 'Data & Horário'}
            </button>
            {dataAberta && (
              <div className="campo-data__painel" role="group" aria-label="Data e horário">
                <div className="linha">
                  {Campo({ nome: 'dataInicio', rotulo: 'Data de início', tipo: 'date', classe: 'campo--visivel' })}
                  {Campo({ nome: 'dataFim', rotulo: 'Data final (opcional)', tipo: 'date', classe: 'campo--visivel' })}
                </div>
                <div className="linha">
                  {Campo({ nome: 'horaInicio', rotulo: 'Hora de início', tipo: 'time', erro: erros.hora, classe: 'campo--visivel' })}
                  {Campo({ nome: 'horaFim', rotulo: 'Hora de fim', tipo: 'time', erro: undefined, classe: 'campo--visivel' })}
                </div>
                <button type="button" className="botao botao--amarelo botao--pequeno" onClick={() => setDataAberta(false)}>Concluído</button>
              </div>
            )}
          </div>
          <label className="campo">
            <span>Categoria</span>
            <select value={campos.categoria} onChange={definir('categoria')} aria-invalid={!!erros.categoria}>
              <option value="">Categoria</option>
              {categorias.map((c) => <option key={c.slug} value={c.slug}>{c.nome}</option>)}
            </select>
            {erros.categoria && <em role="alert">{erros.categoria}</em>}
          </label>
          <label className="campo">
            <span>Formato</span>
            <select value={campos.formato} onChange={definir('formato')} aria-invalid={!!erros.formato}>
              <option value="">Formato</option>
              <option>Presencial</option><option>Online</option><option>Híbrido</option>
            </select>
            {erros.formato && <em role="alert">{erros.formato}</em>}
          </label>
        </div>
        {(erros.dataInicio || erros.dataFim || erros.hora) && <em role="alert">{erros.dataInicio || erros.dataFim || erros.hora}</em>}

        <fieldset className="ingressos-form">
          <legend>Tipos de ingresso</legend>
          {ingressos.map((i, k) => (
            <div className="ingresso-tipo" key={k}>
              <label className="pilula">
                <input aria-label="Nome do ingresso" placeholder="Nome" value={i.nome} onChange={(e) => definirIngresso(k, 'nome', e.target.value)} />
              </label>
              {ingressos.length > 1 && <button type="button" className="ingresso-tipo__remover" onClick={() => setIngressos((l) => l.filter((_, x) => x !== k))} aria-label={`Remover tipo de ingresso ${i.nome}`}>×</button>}
              <label className="pilula">
                <input aria-label="Lugares" type="number" min={1} placeholder="0" value={i.lugares} onChange={(e) => definirIngresso(k, 'lugares', e.target.value)} />
                <span>Lugares</span>
              </label>
              <label className="pilula">
                <input aria-label="Preço em kwanzas" type="number" min={0} placeholder="0,00" value={i.preco} onChange={(e) => definirIngresso(k, 'preco', e.target.value)} />
                <span>Kz</span>
              </label>
            </div>
          ))}
          <button type="button" className="ingresso-copiar" onClick={() => setIngressos((l) => { const u = l[l.length - 1]; return [...l, { ...u, nome: `${u.nome} (cópia)` }]; })}>Copy</button>
          {erros.ingressos && <em role="alert">{erros.ingressos}</em>}
        </fieldset>
      </div>

      <div className="formulario-evento__coluna">
        <div className="carregar">
          <label className="carregar__item carregar__item--principal">
            <span>Imagem Principal</span>
            <IconeDescarregar />
            <input type="file" accept="image/*" hidden onChange={(e) => setPrincipal(e.target.files?.[0] ?? null)} />
          </label>
          <label className="carregar__item carregar__item--galeria">
            <span>Galeria do evento</span>
            <small>Adicionar no máximo 5 fotos e 2 vídeos</small>
            <input type="file" accept="image/*,video/*" multiple hidden onChange={(e) => escolherGaleria(e.target.files)} />
          </label>
        </div>
        {erros.imagem && <em role="alert">{erros.imagem}</em>}
        {previa && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="carregar__previa" src={previa} alt="Pré-visualização da imagem principal" />
        )}
        {galeria.length > 0 && <p className="carregar__contagem">{galeria.length} ficheiro(s) na galeria</p>}

        {Campo({ nome: 'palavrasChave', rotulo: 'Palavras-chave' })}
        <div className="linha">
          {Campo({ nome: 'contacto', rotulo: 'Contacto', tipo: 'tel', inputMode: 'tel' })}
          {Campo({ nome: 'email', rotulo: 'Email', tipo: 'email', inputMode: 'email' })}
        </div>
        <div className="linha linha--4-5">
          <label className="campo">
            <span>Descrição do evento</span>
            <textarea rows={1} placeholder="Descrição do evento" value={campos.descricao} onChange={definir('descricao')} aria-invalid={!!erros.descricao} />
            {erros.descricao && <em role="alert">{erros.descricao}</em>}
          </label>
          {Campo({ nome: 'iban', rotulo: 'Coordenadas Bancárias' })}
        </div>

        {erroGeral && <em role="alert">{erroGeral}</em>}
        <div className="compra__accoes">
          <button type="submit" className="botao botao--verde" disabled={aEnviar}>{aEnviar ? 'A submeter…' : 'Submeter'}</button>
          <button type="button" className="botao botao--vermelho" onClick={descartar}>Descartar</button>
        </div>
      </div>
    </form>
  );
}
