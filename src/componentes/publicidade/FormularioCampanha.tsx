'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Categoria, InfluenciadorPublico } from '@/tipos';
import { useSessao } from '@/contextos/SessaoContexto';
import { ErroApi, mensagemDeErro, pedirApi } from '@/servicos/api';
import { comprimirImagem } from '@/utilitarios/comprimirImagem';
import { formatarKz } from '@/utilitarios/formatar';
import { CACHE_MINIMO, PACOTES } from '@/utilitarios/publicidade';
import { emailValido, telemovelValido } from '@/utilitarios/validacao';
import { SeletorInfluenciadores, type Escolhas } from './SeletorInfluenciadores';
import { useIdioma, useT } from '@/i18n/cliente';

const FORMATOS = ['Presencial', 'Online', 'Híbrido'] as const;
const INICIAL = {
  organizador: '', nome: '', descricao: '', local: '', categoria: '', formato: '', dataInicio: '', dataFim: '', horario: '', ligacao: '', contacto: '', email: '',
  pacote: 'SITE_REDES',
};

interface Props { categorias: Categoria[]; influenciadores: InfluenciadorPublico[] }

export function FormularioCampanha({ categorias, influenciadores }: Props) {
  const idioma = useIdioma(); const t = useT();
  const router = useRouter();
  const { utilizador } = useSessao();
  const [campos, setCampos] = useState(INICIAL);
  const [imagem, setImagem] = useState<File | null>(null);
  const [previa, setPrevia] = useState('');
  const [escolhas, setEscolhas] = useState<Escolhas>({});
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState('');
  const [aEnviar, setAEnviar] = useState(false);

  useEffect(() => {
    if (utilizador) setCampos((c) => ({ ...c, email: c.email || utilizador.email, contacto: c.contacto || (utilizador.contacto ?? ''), organizador: c.organizador || utilizador.nome }));
  }, [utilizador]);
  useEffect(() => {
    if (!imagem) return setPrevia('');
    const url = URL.createObjectURL(imagem);
    setPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [imagem]);

  const definir = (k: keyof typeof INICIAL) => (e: { target: { value: string } }) => setCampos((c) => ({ ...c, [k]: e.target.value }));
  const pacote = PACOTES.find((p) => p.id === campos.pacote)!;
  const totalOfertas = useMemo(() => Object.values(escolhas).reduce((s, v) => s + (Number(v) || 0), 0), [escolhas]);

  function validar() {
    const e: Record<string, string> = {};
    if (!campos.organizador.trim()) e.organizador = t('Indique o organizador.');
    if (!campos.nome.trim()) e.nome = t('Indique o nome do evento.');
    if (campos.descricao.trim().length < 10) e.descricao = t('Descreva o evento (pelo menos 10 caracteres).');
    if (!campos.local.trim()) e.local = t('Indique o local.');
    if (!campos.categoria) e.categoria = t('Escolha uma categoria.');
    if (!campos.formato) e.formato = t('Escolha o formato.');
    if (!campos.dataInicio) e.dataInicio = t('Indique a data de início.');
    if (!campos.dataFim) e.dataFim = t('Indique a data de fim.');
    else if (campos.dataInicio && campos.dataFim < campos.dataInicio) e.dataFim = t('A data de fim não pode ser anterior à de início.');
    if (!campos.horario.trim()) e.horario = t('Indique o horário (ex.: 19h00 - 23h00).');
    if (campos.ligacao.trim() && !/^https?:\/\/\S+\.\S+$/i.test(campos.ligacao.trim())) e.ligacao = t('Indique uma ligação válida (começa por https://).');
    if (!telemovelValido(campos.contacto)) e.contacto = t('Contacto inválido (9 dígitos, começa por 9).');
    if (!emailValido(campos.email)) e.email = t('Email inválido.');
    if (!imagem) e.imagem = t('Adicione a imagem do evento.');
    if (Object.values(escolhas).some((v) => !(Number(v) >= CACHE_MINIMO))) e.influenciadores = t('Cada oferta deve ser de, pelo menos, {valor}.', { valor: formatarKz(CACHE_MINIMO, idioma) });
    setErros(e);
    return Object.keys(e).length === 0;
  }

  async function aoSubmeter(ev: FormEvent) {
    ev.preventDefault();
    setErroGeral('');
    if (!validar()) return;
    const corpo = new FormData();
    corpo.append('dados', JSON.stringify({
      ...campos, ligacao: campos.ligacao.trim() || undefined,
      influenciadores: Object.entries(escolhas).map(([id, v]) => ({ id, cache: Number(v) })),
    }));
    setAEnviar(true);
    try {
      if (imagem) corpo.append('imagem', await comprimirImagem(imagem));
      const criada = await pedirApi<{ id: string }>('/api/publicidade/campanhas', { metodo: 'POST', corpo });
      router.push(`/publicitar/pagamento?campanha=${criada.id}`);
    } catch (e) {
      if (e instanceof ErroApi && e.campos) setErros(e.campos);
      setErroGeral(mensagemDeErro(e));
      setAEnviar(false);
    }
  }

  const campo = (k: keyof typeof INICIAL, rotulo: string, extra: { tipo?: string; ajuda?: string; modo?: 'tel' | 'email' } = {}) => (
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
        <legend>{t('1. O evento')}</legend>
        {campo('organizador', t('Organizador'))}
        {campo('nome', t('Nome do evento'))}
        <label className="pub-campo">
          <span>{t('Descrição')}</span>
          <textarea rows={5} value={campos.descricao} onChange={definir('descricao')} aria-invalid={!!erros.descricao} maxLength={3000} />
          {erros.descricao && <em role="alert">{erros.descricao}</em>}
        </label>
        <div className="pub-linha">
          <label className="pub-campo">
            <span>{t('Categoria')}</span>
            <select value={campos.categoria} onChange={definir('categoria')} aria-invalid={!!erros.categoria}>
              <option value="">{t('Escolha…')}</option>
              {categorias.map((c) => <option key={c.slug} value={c.slug}>{t(c.nome)}</option>)}
            </select>
            {erros.categoria && <em role="alert">{erros.categoria}</em>}
          </label>
          <label className="pub-campo">
            <span>{t('Formato')}</span>
            <select value={campos.formato} onChange={definir('formato')} aria-invalid={!!erros.formato}>
              <option value="">{t('Escolha…')}</option>
              {FORMATOS.map((f) => <option key={f} value={f}>{t(f)}</option>)}
            </select>
            {erros.formato && <em role="alert">{erros.formato}</em>}
          </label>
        </div>
        {campo('local', t('Local (ou plataforma, se for online)'))}
        <div className="pub-linha">
          {campo('dataInicio', t('Data de início'), { tipo: 'date' })}
          {campo('dataFim', t('Data de fim'), { tipo: 'date' })}
        </div>
        {campo('horario', t('Horário'), { ajuda: 'Ex.: 19h00 - 23h00' })}
        {campo('ligacao', t('Ligação para ingressos ou mais informações (opcional)'), { tipo: 'url', ajuda: t('Quem clicar no anúncio é levado para aqui. A Billet não vende os ingressos deste evento.') })}
        <label className="pub-ficheiro">
          <span>{imagem ? t('Imagem: {name}', { name: imagem.name }) : t('Imagem do evento (cartaz)')}</span>
          <input type="file" accept="image/*" onChange={(e) => setImagem(e.target.files?.[0] ?? null)} />
        </label>
        {/* eslint-disable-next-line @next/next/no-img-element -- pré-visualização local (blob:) */}
        {previa && <img className="pub-previa" src={previa} alt={t('Pré-visualização do cartaz')} />}
        {erros.imagem && <em role="alert">{erros.imagem}</em>}
      </fieldset>

      <fieldset>
        <legend>{t('2. Contacto do organizador')}</legend>
        <div className="pub-linha">
          {campo('contacto', t('Contacto'), { tipo: 'tel', modo: 'tel' })}
          {campo('email', 'Email', { tipo: 'email', modo: 'email' })}
        </div>
      </fieldset>

      <fieldset>
        <legend>{t('3. Pacote')}</legend>
        <div className="pub-pacotes" role="radiogroup" aria-label={t('Pacote de publicidade')}>
          {PACOTES.map((p) => (
            <label key={p.id} className={`pub-pacote${campos.pacote === p.id ? ' pub-pacote--activo' : ''}`}>
              <input type="radio" name="pacote" checked={campos.pacote === p.id} onChange={() => setCampos((c) => ({ ...c, pacote: p.id }))} />
              <strong>{t(p.nome)}</strong>
              <span className="pub-pacote__preco">{formatarKz(p.preco, idioma)}</span>
              <small>{t(p.descricao)}</small>
            </label>
          ))}
        </div>
        {erros.pacote && <em role="alert">{erros.pacote}</em>}
      </fieldset>

      <fieldset>
        <legend>{t('4. Influenciadores (opcional)')}</legend>
        <SeletorInfluenciadores influenciadores={influenciadores} escolhas={escolhas} aoAlterar={setEscolhas} />
        {erros.influenciadores && <em role="alert">{erros.influenciadores}</em>}
      </fieldset>

      <div className="pub-resumo">
        <p>{t('Pacote {nome}:', { nome: pacote.nome })}{' '}<strong>{formatarKz(pacote.preco, idioma)}</strong>{' '}{t('(pago agora)')}</p>
        {totalOfertas > 0 && <p>{t('Ofertas a influenciadores: {valor}', { valor: formatarKz(totalOfertas, idioma) })}{' '}<small>{t('(só se pagam depois de aceites)')}</small></p>}
        {erroGeral && <em role="alert">{erroGeral}</em>}
        <button type="submit" className="botao botao--verde" disabled={aEnviar}>{aEnviar ? t('A criar…') : t('Continuar para o pagamento')}</button>
      </div>
    </form>
  );
}
