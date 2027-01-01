'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { PropostaVista } from '@/tipos';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import { formatarDataHora, formatarKz } from '@/utilitarios/formatar';
import { CACHE_MINIMO, ROTULO_PROPOSTA } from '@/utilitarios/publicidade';
import { Avatar } from './Avatar';
import { useIdioma, useT } from '@/i18n/cliente';

/** Cartão de uma proposta com histórico de negociação e acções. Serve o publicitador e o influenciador. */
export function NegociacaoProposta({ proposta: p }: { proposta: PropostaVista }) {
  const idioma = useIdioma(); const t = useT();
  const router = useRouter();
  const [valor, setValor] = useState('');
  const [texto, setTexto] = useState('');
  const [ligacao, setLigacao] = useState(p.publicacaoUrl ?? '');
  const [erro, setErro] = useState('');
  const [aTrabalhar, setATrabalhar] = useState(false);
  const publicitador = p.eu === 'PUBLICITADOR';
  const aberta = p.estado === 'ABERTA';
  const encerrada = p.estado === 'RECUSADA' || p.estado === 'CANCELADA';
  const minhaVez = p.podeAceitar;

  async function enviar(corpo: Record<string, unknown>, limpar = true) {
    setErro('');
    setATrabalhar(true);
    try {
      await pedirApi(`/api/publicidade/propostas/${p.id}`, { metodo: 'POST', corpo });
      if (limpar) { setValor(''); setTexto(''); }
      router.refresh();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setATrabalhar(false);
    }
  }

  function contrapropor() {
    if (!(Number(valor) >= CACHE_MINIMO)) return setErro(t('O valor mínimo é {valor}.', { valor: formatarKz(CACHE_MINIMO, idioma) }));
    enviar({ accao: 'CONTRAPROPOR', valor: Number(valor), texto: texto.trim() || undefined });
  }

  return (
    <article className={`pub-proposta${encerrada ? ' pub-proposta--encerrada' : ''}`}>
      <header>
        {publicitador
          ? <><Avatar nome={p.influenciador.nomeArtistico} foto={p.influenciador.foto} tamanho={44} /><div><strong>{p.influenciador.nomeArtistico}</strong><small>{t('{nicho} · {valor} seguidores', { nicho: p.influenciador.nicho, valor: p.influenciador.seguidores.toLocaleString(idioma === 'en' ? 'en-GB' : idioma) })}</small></div></>
          : <div><strong>{p.campanha.titulo}</strong><small>{p.campanha.local}</small></div>}
        <span className={`pub-estado pub-estado--${p.estado.toLowerCase()}`}>{t(ROTULO_PROPOSTA[p.estado])}</span>
      </header>

      <p className="pub-proposta__valor">
        {encerrada ? t('Último valor') : t('Valor em cima da mesa')}: <strong>{formatarKz(p.cache, idioma)}</strong>
        <small>{' '}{t('Billet {comissaoPercentagem}%: {valor} · influenciador recebe {valor2}', { comissaoPercentagem: p.comissaoPercentagem, valor: formatarKz(p.comissao, idioma), valor2: formatarKz(p.valorInfluenciador, idioma) })}</small>
      </p>

      <ol className="pub-conversa">
        {p.mensagens.map((m) => (
          <li key={m.id} className={m.autor === p.eu ? 'pub-conversa__minha' : undefined}>
            <small>{m.autor === 'PUBLICITADOR' ? t('Publicitador') : t('Influenciador')} · {formatarDataHora(m.criadoEm, idioma)}</small>
            <span>{m.texto}{m.valor !== undefined && <strong> {formatarKz(m.valor, idioma)}</strong>}</span>
          </li>
        ))}
      </ol>

      {p.repassadoEm && <p className="pub-sucesso">{t('Cachê repassado ao influenciador em {valor}.', { valor: formatarDataHora(p.repassadoEm, idioma) })}</p>}
      {p.estado === 'PAGA' && !p.repassadoEm && <p className="pub-ajuda">{t('Cachê pago. A Billet repassa {valor} ao influenciador.', { valor: formatarKz(p.valorInfluenciador, idioma) })}</p>}

      {p.publicacaoUrl && <p><a href={p.publicacaoUrl} target="_blank" rel="noopener noreferrer nofollow">{t('Ver publicação')}</a></p>}
      {p.estado === 'PAGA' && !p.repassadoEm && !publicitador && (
        <div className="pub-proposta__accoes">
          <label className="pub-campo"><span>{t('Link da publicação (necessário para receber)')}</span>
            <input type="url" inputMode="url" placeholder="https://" value={ligacao} onChange={(e) => setLigacao(e.target.value)} />
          </label>
          <button type="button" className="botao botao--pequeno botao--verde" disabled={aTrabalhar || !ligacao.trim()} onClick={() => enviar({ accao: 'PUBLICAR', ligacao: ligacao.trim() }, false)}>{t('Guardar publicação')}</button>
        </div>
      )}

      {!encerrada && (
        <div className="pub-proposta__accoes">
          {aberta && !minhaVez && <p className="pub-ajuda">{t('À espera da resposta')}{' '}{publicitador ? t('do influenciador') : t('do publicitador')}.</p>}
          {aberta && minhaVez && <button type="button" className="botao botao--pequeno botao--verde" disabled={aTrabalhar} onClick={() => enviar({ accao: 'ACEITAR' }, false)}>{t('Aceitar {valor}', { valor: formatarKz(p.cache, idioma) })}</button>}
          {p.estado === 'ACEITE' && publicitador && (
            <Link className="botao botao--pequeno botao--verde" href={`/publicitar/pagamento?proposta=${p.id}`}>{t('Pagar {valor}', { valor: formatarKz(p.cache, idioma) })}</Link>
          )}
          {p.estado === 'ACEITE' && !publicitador && <p className="pub-ajuda">{t('Valor aceite. A aguardar o pagamento do publicitador.')}</p>}
          {(aberta || p.estado === 'ACEITE') && (
            <button type="button" className="botao botao--pequeno botao--vermelho" disabled={aTrabalhar}
              onClick={() => window.confirm(t('Recusar esta proposta? A negociação termina.')) && enviar({ accao: 'RECUSAR' }, false)}>
              {publicitador ? t('Desistir') : t('Recusar')}
            </button>
          )}
        </div>
      )}

      {!encerrada && p.estado !== 'PAGA' && (
        <details className="pub-proposta__responder">
          <summary>{aberta && minhaVez ? t('Propor outro valor ou escrever') : t('Escrever mensagem')}</summary>
          {aberta && minhaVez && (
            <label className="pub-campo"><span>{t('Novo valor (Kz)')}</span>
              <input type="number" inputMode="numeric" min={CACHE_MINIMO} step={1000} value={valor} onChange={(e) => setValor(e.target.value)} />
            </label>
          )}
          <label className="pub-campo"><span>{t('Mensagem')}</span><textarea rows={2} maxLength={500} value={texto} onChange={(e) => setTexto(e.target.value)} /></label>
          <div className="pub-proposta__accoes">
            {aberta && minhaVez && <button type="button" className="botao botao--pequeno botao--amarelo" disabled={aTrabalhar || !valor} onClick={contrapropor}>{t('Propor valor')}</button>}
            <button type="button" className="botao botao--pequeno botao--contorno" disabled={aTrabalhar || !texto.trim()} onClick={() => enviar({ accao: 'MENSAGEM', texto: texto.trim() })}>{t('Enviar mensagem')}</button>
          </div>
        </details>
      )}
      {erro && <em role="alert">{erro}</em>}
    </article>
  );
}
