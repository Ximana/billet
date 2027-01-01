'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import type { Categoria } from '@/tipos';
import { IconeDescarregar } from '@/componentes/ui/Icones';
import { MAX_SESSOES, MAX_TIPOS, PREDEFINIDOS, diaSeguinte } from '@/utilitarios/formularioEvento';
import { comprimirImagem } from '@/utilitarios/comprimirImagem';
import { MAX_PEDIDO, enviarVideos } from '@/utilitarios/enviarVideos';
import { emailValido, ibanValido, telemovelValido } from '@/utilitarios/validacao';
import { useSessao } from '@/contextos/SessaoContexto';
import { ErroApi, mensagemDeErro, pedirApi } from '@/servicos/api';
import { useT } from '@/i18n/cliente';
import { AvisoCondicoes } from '@/componentes/legal/AceitarTermos';

interface LinhaIngresso { id?: string; nome: string; descricao: string; lugares: string; preco: string; limite: string }
interface LinhaSessao { data: string; horaInicio: string; horaFim: string; local: string; categoria: string; formato: string }

const FORMATOS = ['Presencial', 'Online', 'Híbrido'] as const;
const PISTA_LOCAL: Record<string, string> = { Online: 'Plataforma ou ligação (ex.: Zoom)', 'Híbrido': 'Local e/ou ligação' };

const INICIAL = {
  organizador: '', nome: '',
  palavrasChave: '', contacto: '', email: '', descricao: '', iban: '', ligacaoAcesso: '',
};
const novoIngresso = (nome = ''): LinhaIngresso => ({ nome, descricao: '', lugares: '', preco: '', limite: '10' });
const INGRESSOS_INICIAIS: LinhaIngresso[] = [novoIngresso('Normal'), novoIngresso('VIP')];
const SESSOES_INICIAIS: LinhaSessao[] = [{ data: '', horaInicio: '', horaFim: '', local: '', categoria: '', formato: '' }];

export interface DadosEdicaoFormulario {
  slug: string;
  publicado: boolean;
  imagem: string | null;
  campos: typeof INICIAL;
  ingressos: LinhaIngresso[];
  sessoes: LinhaSessao[];
}

export function FormularioCriarEvento({ categorias, comissao, edicao }: { categorias: Categoria[]; comissao: number; edicao?: DadosEdicaoFormulario }) {
  const t = useT();
  const { utilizador } = useSessao();
  const [campos, setCampos] = useState(edicao?.campos ?? INICIAL);
  const [ingressos, setIngressos] = useState<LinhaIngresso[]>(edicao?.ingressos ?? INGRESSOS_INICIAIS);
  const [sessoes, setSessoes] = useState<LinhaSessao[]>(edicao?.sessoes ?? SESSOES_INICIAIS);
  const [principal, setPrincipal] = useState<File | null>(null);
  const [previa, setPrevia] = useState<string | null>(null);
  const [galeria, setGaleria] = useState<File[]>([]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [submetido, setSubmetido] = useState(false);
  const [pendente, setPendente] = useState(false);
  const [aEnviar, setAEnviar] = useState(false);
  const [erroGeral, setErroGeral] = useState('');

  useEffect(() => {
    if (!principal) return setPrevia(null);
    const url = URL.createObjectURL(principal);
    setPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [principal]);

  useEffect(() => {
    if (utilizador && !edicao) setCampos((c) => ({ ...c, email: c.email || utilizador.email, contacto: c.contacto || (utilizador.contacto ?? '') }));
  }, [utilizador, edicao]);

  const definir = (nome: keyof typeof INICIAL) => (e: { target: { value: string } }) =>
    setCampos((c) => ({ ...c, [nome]: e.target.value }));

  const definirIngresso = (i: number, parte: keyof LinhaIngresso, valor: string) =>
    setIngressos((l) => l.map((x, k) => (k === i ? { ...x, [parte]: valor } : x)));
  const definirSessao = (i: number, parte: keyof LinhaSessao, valor: string) =>
    setSessoes((l) => l.map((x, k) => (k === i ? { ...x, [parte]: valor } : x)));
  const adicionarSessao = () => setSessoes((l) => {
    const u = l[l.length - 1];
    return [...l, { data: u.data ? diaSeguinte(u.data) : '', horaInicio: u.horaInicio, horaFim: u.horaFim, local: u.local, categoria: u.categoria, formato: u.formato }];
  });
  const duplicarSessao = (i: number) => setSessoes((l) => {
    const copia = { ...l[i], data: l[i].data ? diaSeguinte(l[i].data) : '' };
    return [...l.slice(0, i + 1), copia, ...l.slice(i + 1)];
  });
  const adicionarTipo = (nome: string) => setIngressos((l) => (l.length >= MAX_TIPOS ? l : [...l, novoIngresso(nome)]));
  const erroDe = (prefixo: string) => Object.entries(erros).find(([k]) => k === prefixo || k.startsWith(`${prefixo}.`))?.[1];

  function escolherGaleria(ficheiros: FileList | null) {
    const lista = Array.from(ficheiros ?? []);
    const fotos = lista.filter((f) => f.type.startsWith('image/')).slice(0, 5);
    const videos = lista.filter((f) => f.type.startsWith('video/')).slice(0, 2);
    setGaleria([...fotos, ...videos]);
  }

  function validar() {
    const e: Record<string, string> = {};
    if (!campos.organizador.trim()) e.organizador = t('Indique o organizador.');
    if (!campos.nome.trim()) e.nome = t('Indique o nome do evento.');
    const sessaoIncompleta = sessoes.some((x) => !x.data || !x.horaInicio || !x.horaFim || !x.local.trim());
    if (sessaoIncompleta) e.sessoes = t('Preencha a data, o horário e o local de todas as sessões.');
    else if (sessoes.some((x) => !x.categoria || !x.formato)) e.sessoes = t('Escolha a categoria e o formato de todas as sessões.');
    else if (sessoes.some((x) => x.horaFim <= x.horaInicio)) e.sessoes = t('Em cada sessão, a hora de fim tem de ser depois da hora de início.');
    else if (new Set(sessoes.map((x) => `${x.data}|${x.horaInicio}|${x.local.trim().toLowerCase()}`)).size !== sessoes.length) e.sessoes = t('Há sessões repetidas (mesmo dia, hora e local).');
    if (!telemovelValido(campos.contacto)) e.contacto = t('Contacto inválido (9 dígitos, começa por 9).');
    if (!emailValido(campos.email)) e.email = t('Email inválido.');
    if (!ibanValido(campos.iban)) e.iban = t('IBAN inválido (AO06 seguido de 21 dígitos).');
    if (campos.ligacaoAcesso.trim() && !/^https:\/\/\S+\.\S+$/i.test(campos.ligacaoAcesso.trim())) e.ligacaoAcesso = t('Indique uma ligação válida (começa por https://).');
    if (!campos.descricao.trim()) e.descricao = t('Descreva o evento.');
    if (!principal && !edicao) e.imagem = t('Adicione a imagem principal.');
    const validos = ingressos.filter((i) => i.nome.trim() && Number(i.lugares) > 0 && Number(i.preco) >= 0 && i.preco !== '' && Number(i.limite) >= 1);
    if (validos.length === 0 || validos.length !== ingressos.length) e.ingressos = t('Preencha nome, lugares e preço de todos os tipos de ingresso.');
    else if (new Set(ingressos.map((i) => i.nome.trim().toLowerCase())).size !== ingressos.length) e.ingressos = t('Os tipos de ingresso devem ter nomes diferentes.');
    setErros(e);
    return Object.keys(e).length === 0;
  }

  async function aoSubmeter(ev: FormEvent) {
    ev.preventDefault();
    setErroGeral('');
    if (!validar()) return;

    const { organizador, nome, palavrasChave, contacto, email, descricao, iban, ligacaoAcesso } = campos;
    const corpo = new FormData();
    const dados = {
      organizador, nome, palavrasChave, contacto, email, descricao, iban, ligacaoAcesso: ligacaoAcesso.trim(),
      sessoes: sessoes.map((x) => ({ data: x.data, horaInicio: x.horaInicio, horaFim: x.horaFim, local: x.local.trim(), categoria: x.categoria, formato: x.formato })),
      ingressos: ingressos.map((i) => ({ ...(i.id && { id: i.id }), nome: i.nome, descricao: i.descricao, lugares: Number(i.lugares), preco: Number(i.preco), limiteCompra: Number(i.limite) })),
    };

    setAEnviar(true);
    try {
      // Reduz as fotos no telemóvel antes de enviar: poupa dados e acelera o envio em redes lentas.
      const [principalLeve, ...galeriaLeve] = await Promise.all([principal, ...galeria].map((f) => (f ? comprimirImagem(f) : f)));
      const ficheiros = galeriaLeve.filter((f): f is File => !!f);
      const enviados = await enviarVideos(ficheiros.filter((f) => f.type.startsWith('video/')))
        .catch(() => { throw new Error(t('Não foi possível enviar o vídeo. Tente novamente.')); });
      const anexos = enviados.directo ? ficheiros.filter((f) => !f.type.startsWith('video/')) : ficheiros;
      if (enviados.directo && [principalLeve, ...anexos].reduce((s, f) => s + (f?.size ?? 0), 0) > MAX_PEDIDO) {
        throw new Error(t('As fotografias são demasiado pesadas (máximo de 4 MB no total). Escolha imagens mais pequenas.'));
      }
      corpo.append('dados', JSON.stringify({ ...dados, videos: enviados.urls }));
      if (principalLeve) corpo.append('principal', principalLeve);
      anexos.forEach((f) => corpo.append('galeria', f));
      if (edicao) setPendente((await pedirApi<{ pendente: boolean }>(`/api/gestao/eventos/${edicao.slug}`, { metodo: 'PATCH', corpo })).pendente);
      else await pedirApi('/api/eventos', { metodo: 'POST', corpo });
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
    if (!window.confirm(t('Descartar este evento? Os dados preenchidos serão perdidos.'))) return;
    setCampos({ ...INICIAL, email: utilizador?.email ?? '', contacto: utilizador?.contacto ?? '' });
    setIngressos(INGRESSOS_INICIAIS);
    setSessoes(SESSOES_INICIAIS);
    setPrincipal(null);
    setGaleria([]);
    setErros({});
  }

  if (submetido && edicao) {
    return (
      <div className="confirmacao">
        <h2>{t('Alterações guardadas')}</h2>
        <p>{pendente ? t('As alterações ao que o público vê (título, descrição, imagens, sessões e preços) só mudam depois de aprovadas pela equipa Billet.') : t('O evento foi actualizado.')}</p>
        <div className="compra__accoes"><Link href={`/vender/gerir/${edicao.slug}`} className="botao botao--amarelo">{t('Voltar ao evento')}</Link></div>
      </div>
    );
  }

  if (submetido) {
    return (
      <div className="confirmacao">
        <h2>{t('Evento submetido')}</h2>
        <p>{t('O evento «{nome}» foi enviado para aprovação. Receberá um email em {email} assim que for publicado.', { nome: campos.nome, email: campos.email })}</p>
        <div className="compra__accoes">
          <Link href="/vender/gerir" className="botao botao--amarelo">{t('Gerir eventos')}</Link>
          <button type="button" className="botao botao--verde" onClick={() => { setSubmetido(false); descartarSemPergunta(); }}>{t('Criar outro evento')}</button>
        </div>
      </div>
    );
  }

  function descartarSemPergunta() {
    setCampos(INICIAL); setIngressos(INGRESSOS_INICIAIS); setSessoes(SESSOES_INICIAIS); setPrincipal(null); setGaleria([]); setErros({});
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
        {Campo({ nome: 'organizador', rotulo: t('Organizador') })}
        {Campo({ nome: 'nome', rotulo: t('Nome do evento') })}
        <fieldset className="sessoes-form">
          <legend>{t('Sessões')}</legend>
          <p className="sessoes-form__ajuda">{t('Um evento pode ter vários dias, cada um com horário, local, categoria e formato próprios (por exemplo, três dias presenciais e um online): adicione uma sessão por dia.')}</p>
          {sessoes.map((x, i) => (
            <div className="sessao" key={i}>
              <span className="sessao__numero">{sessoes.length > 1 ? t('Sessão {n}', { n: i + 1 }) : t('Sessão')}</span>
              <label className="pilula sessao__data"><input aria-label={t('Data da sessão {n}', { n: i + 1 })} type="date" value={x.data} onChange={(e) => definirSessao(i, 'data', e.target.value)} /></label>
              <label className="pilula"><span>{t('Das')}</span><input aria-label={t('Hora de início da sessão {n}', { n: i + 1 })} type="time" value={x.horaInicio} onChange={(e) => definirSessao(i, 'horaInicio', e.target.value)} /></label>
              <label className="pilula"><span>{t('às')}</span><input aria-label={t('Hora de fim da sessão {n}', { n: i + 1 })} type="time" value={x.horaFim} onChange={(e) => definirSessao(i, 'horaFim', e.target.value)} /></label>
              <label className="pilula sessao__local"><input aria-label={t('Local da sessão {n}', { n: i + 1 })} placeholder={t(PISTA_LOCAL[x.formato] ?? 'Local')} value={x.local} onChange={(e) => definirSessao(i, 'local', e.target.value)} /></label>
              <label className="pilula sessao__categoria">
                <select aria-label={t('Categoria da sessão {n}', { n: i + 1 })} value={x.categoria} onChange={(e) => definirSessao(i, 'categoria', e.target.value)}>
                  <option value="">{t('Categoria')}</option>
                  {categorias.map((c) => <option key={c.slug} value={c.slug}>{t(c.nome)}</option>)}
                </select>
              </label>
              <label className="pilula sessao__formato">
                <select aria-label={t('Formato da sessão {n}', { n: i + 1 })} value={x.formato} onChange={(e) => definirSessao(i, 'formato', e.target.value)}>
                  <option value="">{t('Formato')}</option>
                  {FORMATOS.map((f) => <option key={f} value={f}>{t(f)}</option>)}
                </select>
              </label>
              <span className="sessao__accoes">
                <button type="button" onClick={() => duplicarSessao(i)} disabled={sessoes.length >= MAX_SESSOES} aria-label={t('Duplicar a sessão {n} para o dia seguinte', { n: i + 1 })} title={t('Duplicar para o dia seguinte')}>⧉</button>
                {sessoes.length > 1 && <button type="button" onClick={() => setSessoes((l) => l.filter((_, k) => k !== i))} aria-label={t('Remover a sessão {n}', { n: i + 1 })}>×</button>}
              </span>
            </div>
          ))}
          <button type="button" className="ingresso-copiar" onClick={adicionarSessao} disabled={sessoes.length >= MAX_SESSOES}>{t('+ Adicionar sessão')}</button>
          {erroDe('sessoes') && <em role="alert">{erroDe('sessoes')}</em>}
        </fieldset>

        <fieldset className="ingressos-form">
          <legend>{t('Tipos de ingresso')}</legend>
          <p className="sessoes-form__ajuda">{t('Crie os tipos que o seu evento precisa (zonas, bancadas, camarotes…). Escolha um nome sugerido ou escreva o seu.')}</p>
          <div className="ingressos-form__sugestoes" role="group" aria-label={t('Sugestões de tipos de ingresso')}>
            {PREDEFINIDOS.map((n) => (
              <button key={n} type="button" onClick={() => adicionarTipo(t(n))} disabled={ingressos.length >= MAX_TIPOS || ingressos.some((i) => i.nome.trim().toLowerCase() === t(n).toLowerCase())}>+ {t(n)}</button>
            ))}
            <button type="button" onClick={() => adicionarTipo('')} disabled={ingressos.length >= MAX_TIPOS}>{t('+ Outro')}</button>
          </div>
          {ingressos.map((i, k) => (
            <div className="ingresso-tipo" key={k}>
              <label className="pilula ingresso-tipo__nome">
                <input aria-label={t('Nome do ingresso')} placeholder={t('Nome (ex.: Camarote A)')} maxLength={40} value={i.nome} onChange={(e) => definirIngresso(k, 'nome', e.target.value)} />
              </label>
              <label className="pilula">
                <input aria-label={t('Lugares')} type="number" min={1} placeholder="0" value={i.lugares} onChange={(e) => definirIngresso(k, 'lugares', e.target.value)} />
                <span>{t('Lugares')}</span>
              </label>
              <label className="pilula">
                <input aria-label={t('Preço em kwanzas')} type="number" min={0} placeholder="0" value={i.preco} onChange={(e) => definirIngresso(k, 'preco', e.target.value)} />
                <span>Kz</span>
              </label>
              <label className="pilula">
                <input aria-label={t('Máximo por compra')} type="number" min={1} max={50} value={i.limite} onChange={(e) => definirIngresso(k, 'limite', e.target.value)} />
                <span>{t('Máx./compra')}</span>
              </label>
              <label className="pilula ingresso-tipo__descricao">
                <input aria-label={t('Descrição do ingresso (opcional)')} placeholder={t('Descrição (opcional): zona, o que inclui…')} maxLength={160} value={i.descricao} onChange={(e) => definirIngresso(k, 'descricao', e.target.value)} />
              </label>
              {ingressos.length > 1 && <button type="button" className="ingresso-tipo__remover" onClick={() => setIngressos((l) => l.filter((_, x) => x !== k))} aria-label={t('Remover tipo de ingresso {nome}', { nome: i.nome })}>×</button>}
            </div>
          ))}
          <button type="button" className="ingresso-copiar" disabled={ingressos.length >= MAX_TIPOS}
            onClick={() => setIngressos((l) => { const u = l[l.length - 1]; return [...l, { ...u, nome: u.nome ? t('{nome} (cópia)', { nome: u.nome }) : '' }]; })}>{t('Duplicar último tipo')}</button>
          {erros.ingressos && <em role="alert">{erros.ingressos}</em>}
        </fieldset>
      </div>

      <div className="formulario-evento__coluna">
        <div className="carregar">
          <label className="carregar__item carregar__item--principal">
            <span>{t('Imagem Principal')}</span>
            <IconeDescarregar />
            <input type="file" accept="image/*" hidden onChange={(e) => setPrincipal(e.target.files?.[0] ?? null)} />
          </label>
          <label className="carregar__item carregar__item--galeria">
            <span>{t('Galeria do evento')}</span>
            <small>{t('Adicionar no máximo 5 fotos e 2 vídeos')}</small>
            <input type="file" accept="image/*,video/*" multiple hidden onChange={(e) => escolherGaleria(e.target.files)} />
          </label>
        </div>
        {erros.imagem && <em role="alert">{erros.imagem}</em>}
        {edicao?.imagem && !previa && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="carregar__previa" src={edicao.imagem} alt="" />
        )}
        {edicao && <p className="sessoes-form__ajuda">{t('Deixe as imagens como estão para as manter. Escolher ficheiros novos na galeria substitui a galeria actual.')}{edicao.publicado && <> {t('Alterar o título, as sessões ou os preços pede nova aprovação.')}</>}</p>}
        {previa && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="carregar__previa" src={previa} alt={t('Pré-visualização da imagem principal')} />
        )}
        {galeria.length > 0 && <p className="carregar__contagem">{t('{length} ficheiro(s) na galeria', { length: galeria.length })}</p>}

        {Campo({ nome: 'palavrasChave', rotulo: t('Palavras-chave') })}
        <div className="linha">
          {Campo({ nome: 'contacto', rotulo: t('Contacto'), tipo: 'tel', inputMode: 'tel' })}
          {Campo({ nome: 'email', rotulo: t('Email'), tipo: 'email', inputMode: 'email' })}
        </div>
        <div className="linha linha--4-5">
          <label className="campo">
            <span>{t('Descrição do evento')}</span>
            <textarea rows={1} placeholder={t('Descrição do evento')} value={campos.descricao} onChange={definir('descricao')} aria-invalid={!!erros.descricao} />
            {erros.descricao && <em role="alert">{erros.descricao}</em>}
          </label>
          {Campo({ nome: 'iban', rotulo: t('Coordenadas Bancárias') })}
          {(!!campos.ligacaoAcesso || sessoes.some((x) => x.formato && x.formato !== 'Presencial')) && Campo({ nome: 'ligacaoAcesso', rotulo: t('Link para assistir online (só quem tem ingresso o vê)') })}
        </div>

        <p className="sessoes-form__ajuda">{t('A Billet retém {percentagem}% de cada ingresso vendido e transfere o restante para o seu IBAN depois de o evento terminar.', { percentagem: comissao })}</p>

        {!edicao && <AvisoCondicoes documento="organizadores" />}
        {erroGeral && <em role="alert">{erroGeral}</em>}
        <div className="compra__accoes">
          <button type="submit" className="botao botao--verde" disabled={aEnviar}>{aEnviar ? t('A submeter…') : edicao ? t('Guardar alterações') : t('Submeter')}</button>
          {edicao
            ? <Link href={`/vender/gerir/${edicao.slug}`} className="botao botao--contorno">{t('Voltar')}</Link>
            : <button type="button" className="botao botao--vermelho" onClick={descartar}>{t('Descartar')}</button>}
        </div>
      </div>
    </form>
  );
}
