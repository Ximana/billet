'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { PropostaVista } from '@/tipos';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import { formatarDataHora, formatarKz } from '@/utilitarios/formatar';
import { CACHE_MINIMO, ROTULO_PROPOSTA } from '@/utilitarios/publicidade';
import { Avatar } from './Avatar';

/** Cartão de uma proposta com histórico de negociação e acções. Serve o publicitador e o influenciador. */
export function NegociacaoProposta({ proposta: p }: { proposta: PropostaVista }) {
  const router = useRouter();
  const [valor, setValor] = useState('');
  const [texto, setTexto] = useState('');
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
    if (!(Number(valor) >= CACHE_MINIMO)) return setErro(`O valor mínimo é ${formatarKz(CACHE_MINIMO)}.`);
    enviar({ accao: 'CONTRAPROPOR', valor: Number(valor), texto: texto.trim() || undefined });
  }

  return (
    <article className={`pub-proposta${encerrada ? ' pub-proposta--encerrada' : ''}`}>
      <header>
        {publicitador
          ? <><Avatar nome={p.influenciador.nomeArtistico} foto={p.influenciador.foto} tamanho={44} /><div><strong>{p.influenciador.nomeArtistico}</strong><small>{p.influenciador.nicho} · {p.influenciador.seguidores.toLocaleString('pt-AO')} seguidores</small></div></>
          : <div><strong>{p.campanha.titulo}</strong><small>{p.campanha.local}</small></div>}
        <span className={`pub-estado pub-estado--${p.estado.toLowerCase()}`}>{ROTULO_PROPOSTA[p.estado]}</span>
      </header>

      <p className="pub-proposta__valor">
        {encerrada ? 'Último valor' : 'Valor em cima da mesa'}: <strong>{formatarKz(p.cache)}</strong>
        <small> Billet {p.comissaoPercentagem}%: {formatarKz(p.comissao)} · influenciador recebe {formatarKz(p.valorInfluenciador)}</small>
      </p>

      <ol className="pub-conversa">
        {p.mensagens.map((m) => (
          <li key={m.id} className={m.autor === p.eu ? 'pub-conversa__minha' : undefined}>
            <small>{m.autor === 'PUBLICITADOR' ? 'Publicitador' : 'Influenciador'} · {formatarDataHora(m.criadoEm)}</small>
            <span>{m.texto}{m.valor !== undefined && <strong> {formatarKz(m.valor)}</strong>}</span>
          </li>
        ))}
      </ol>

      {p.repassadoEm && <p className="pub-sucesso">Cachê repassado ao influenciador em {formatarDataHora(p.repassadoEm)}.</p>}
      {p.estado === 'PAGA' && !p.repassadoEm && <p className="pub-ajuda">Cachê pago. A Billet repassa {formatarKz(p.valorInfluenciador)} ao influenciador.</p>}

      {!encerrada && (
        <div className="pub-proposta__accoes">
          {aberta && !minhaVez && <p className="pub-ajuda">À espera da resposta {publicitador ? 'do influenciador' : 'do publicitador'}.</p>}
          {aberta && minhaVez && <button type="button" className="botao botao--pequeno botao--verde" disabled={aTrabalhar} onClick={() => enviar({ accao: 'ACEITAR' }, false)}>Aceitar {formatarKz(p.cache)}</button>}
          {p.estado === 'ACEITE' && publicitador && (
            <Link className="botao botao--pequeno botao--verde" href={`/publicitar/pagamento?proposta=${p.id}`}>Pagar {formatarKz(p.cache)}</Link>
          )}
          {p.estado === 'ACEITE' && !publicitador && <p className="pub-ajuda">Valor aceite. A aguardar o pagamento do publicitador.</p>}
          {(aberta || p.estado === 'ACEITE') && (
            <button type="button" className="botao botao--pequeno botao--vermelho" disabled={aTrabalhar}
              onClick={() => window.confirm('Recusar esta proposta? A negociação termina.') && enviar({ accao: 'RECUSAR' }, false)}>
              {publicitador ? 'Desistir' : 'Recusar'}
            </button>
          )}
        </div>
      )}

      {!encerrada && p.estado !== 'PAGA' && (
        <details className="pub-proposta__responder">
          <summary>{aberta && minhaVez ? 'Propor outro valor ou escrever' : 'Escrever mensagem'}</summary>
          {aberta && minhaVez && (
            <label className="pub-campo"><span>Novo valor (Kz)</span>
              <input type="number" inputMode="numeric" min={CACHE_MINIMO} step={1000} value={valor} onChange={(e) => setValor(e.target.value)} />
            </label>
          )}
          <label className="pub-campo"><span>Mensagem</span><textarea rows={2} maxLength={500} value={texto} onChange={(e) => setTexto(e.target.value)} /></label>
          <div className="pub-proposta__accoes">
            {aberta && minhaVez && <button type="button" className="botao botao--pequeno botao--amarelo" disabled={aTrabalhar || !valor} onClick={contrapropor}>Propor valor</button>}
            <button type="button" className="botao botao--pequeno botao--contorno" disabled={aTrabalhar || !texto.trim()} onClick={() => enviar({ accao: 'MENSAGEM', texto: texto.trim() })}>Enviar mensagem</button>
          </div>
        </details>
      )}
      {erro && <em role="alert">{erro}</em>}
    </article>
  );
}
