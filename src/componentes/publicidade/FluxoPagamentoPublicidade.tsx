'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import type { MetodoPagamento, Pagamento } from '@/tipos';
import { formatarKz, formatarTempo } from '@/utilitarios/formatar';
import { telemovelValido } from '@/utilitarios/validacao';
import { useIdioma, useT } from '@/i18n/cliente';

type Etapa = 'metodo' | 'a-pagar' | 'confirmado' | 'expirado' | 'falhou';

interface Props {
  alvo: 'CAMPANHA' | 'PROPOSTA';
  id: string;
  montante: number;
  /** O que se está a pagar, ex.: «Pacote Premium — Festival X». */
  descricao: string;
  /** Para onde ir depois de concluído. */
  destino: string;
}

/** Pagamento de um pacote de publicidade ou de um cachê (Multicaixa Express ou referência). */
export function FluxoPagamentoPublicidade({ alvo, id, montante, descricao, destino }: Props) {
  const idioma = useIdioma(); const t = useT();
  const [etapa, setEtapa] = useState<Etapa>('metodo');
  const [metodo, setMetodo] = useState<MetodoPagamento>('MULTICAIXA_EXPRESS');
  const [telemovel, setTelemovel] = useState('');
  const [erro, setErro] = useState('');
  const [aTrabalhar, setATrabalhar] = useState(false);
  const [pagamento, setPagamento] = useState<Pagamento | null>(null);
  const [restante, setRestante] = useState(0);
  const concluido = useRef(false);

  const verificar = useCallback(async (silencioso = false) => {
    if (!pagamento || concluido.current) return;
    if (!silencioso) setATrabalhar(true);
    try {
      const actual = await pedirApi<Pagamento>(`/api/publicidade/pagamentos/${pagamento.id}`);
      if (actual.estado === 'CONFIRMADO') { concluido.current = true; setEtapa('confirmado'); }
      else if (actual.estado === 'FALHADO') setEtapa('falhou');
      else if (actual.estado === 'EXPIRADO' || actual.estado === 'CANCELADO') setEtapa('expirado');
      else if (!silencioso) setErro(t('Ainda não recebemos a confirmação. Aprove o pedido e tente novamente.'));
    } catch (e) {
      if (!silencioso) setErro(mensagemDeErro(e));
    } finally {
      if (!silencioso) setATrabalhar(false);
    }
  }, [pagamento, t]);

  useEffect(() => {
    if (etapa !== 'a-pagar' || !pagamento) return;
    const fim = new Date(pagamento.expiraEm).getTime();
    const calcular = () => setRestante(Math.max(Math.round((fim - Date.now()) / 1000), 0));
    calcular();
    const relogio = setInterval(calcular, 1000);
    const consulta = setInterval(() => { if (!document.hidden) verificar(true); }, 4000);
    const aoVoltar = () => { if (!document.hidden) verificar(true); };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => { clearInterval(relogio); clearInterval(consulta); document.removeEventListener('visibilitychange', aoVoltar); };
  }, [etapa, pagamento, verificar]);

  useEffect(() => { if (etapa === 'a-pagar' && restante === 0 && pagamento) verificar(true); }, [etapa, restante, pagamento, verificar]);

  async function iniciar() {
    setErro('');
    if (metodo === 'MULTICAIXA_EXPRESS' && !telemovelValido(telemovel)) return setErro(t('Indique um número válido (9 dígitos, começa por 9).'));
    setATrabalhar(true);
    try {
      const criado = await pedirApi<Pagamento>('/api/publicidade/pagamentos', {
        metodo: 'POST',
        corpo: metodo === 'MULTICAIXA_EXPRESS' ? { alvo, id, metodo, telemovel: telemovel.replace(/\s/g, '') } : { alvo, id, metodo },
      });
      setPagamento(criado);
      setEtapa('a-pagar');
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setATrabalhar(false);
    }
  }

  if (etapa === 'confirmado') {
    return (
      <div className="pub-pagamento-ok">
        <h2>{t('Pagamento confirmado')}</h2>
        <p>{alvo === 'CAMPANHA' ? t('A sua campanha vai ser revista pela nossa equipa. Avisamos por email assim que estiver no ar.') : t('O cachê foi pago. O influenciador já pode avançar com a divulgação.')}</p>
        <Link href={destino} className="botao botao--amarelo">{t('Concluir')}</Link>
      </div>
    );
  }

  const expressa = (pagamento?.metodo ?? metodo) === 'MULTICAIXA_EXPRESS';
  return (
    <div className="pub-pagamento">
      <p className="pub-pagamento__resumo">{descricao}<strong>{formatarKz(pagamento?.montante ?? montante, idioma)}</strong></p>

      {etapa === 'metodo' && (
        <>
          <h2>{t('Como deseja pagar?')}</h2>
          <fieldset className="metodos">
            <legend className="so-leitores">{t('Método de pagamento')}</legend>
            <label className={`metodo${metodo === 'MULTICAIXA_EXPRESS' ? ' metodo--activo' : ''}`}>
              <span>Multicaixa Express</span>
              <input type="radio" name="metodo" checked={metodo === 'MULTICAIXA_EXPRESS'} onChange={() => setMetodo('MULTICAIXA_EXPRESS')} />
            </label>
            <small>{t('Pague com o seu número: aprove o pedido na aplicação.')}</small>
            <label className={`metodo${metodo === 'REFERENCIA' ? ' metodo--activo' : ''}`}>
              <span>{t('Pagamento por referência')}</span>
              <input type="radio" name="metodo" checked={metodo === 'REFERENCIA'} onChange={() => setMetodo('REFERENCIA')} />
            </label>
            <small>{t('Geramos uma referência para pagar num ATM, no Multicaixa Express ou no Internet Banking.')}</small>
          </fieldset>
          {metodo === 'MULTICAIXA_EXPRESS' && (
            <label className="campo"><span>{t('Número associado ao Multicaixa Express')}</span>
              <input type="tel" inputMode="tel" placeholder={t('9XX XXX XXX')} value={telemovel} onChange={(e) => setTelemovel(e.target.value)} aria-invalid={!!erro} />
            </label>
          )}
          {erro && <em role="alert">{erro}</em>}
          <button type="button" className="botao botao--verde botao--largo" onClick={iniciar} disabled={aTrabalhar}>{aTrabalhar ? t('A processar…') : t('Pagar')}</button>
        </>
      )}

      {etapa === 'a-pagar' && pagamento && (
        <>
          {expressa ? (
            <div className="pagamento__caixa">
              <span className="pagamento__pontos" aria-hidden="true"><i /><i /><i /></span>
              <h2>{t('Aprove o pagamento no Multicaixa Express')}</h2>
              <p>{t('Enviámos um pedido de {valor} para o número {telemovel}.', { valor: formatarKz(pagamento.montante, idioma), telemovel })}</p>
              <span className="pagamento__tempo">{t('Expira em {valor}', { valor: formatarTempo(restante) })}</span>
            </div>
          ) : (
            <div className="pagamento__caixa">
              <h2>{t('Pagamento por referência')}</h2>
              <dl className="referencia">
                <div><dt>{t('Entidade')}</dt><dd>{pagamento.entidade}</dd></div>
                <div><dt>{t('Referência')}</dt><dd>{pagamento.referencia?.replace(/(\d{3})(?=\d)/g, '$1 ')}</dd></div>
                <div><dt>{t('Montante')}</dt><dd>{formatarKz(pagamento.montante, idioma)}</dd></div>
              </dl>
              <span className="pagamento__tempo">{t('Válida durante {valor}', { valor: formatarTempo(restante) })}</span>
            </div>
          )}
          {erro && <em role="alert">{erro}</em>}
          <button type="button" className="botao botao--verde botao--largo" onClick={() => verificar()} disabled={aTrabalhar}>
            {aTrabalhar ? t('A verificar…') : expressa ? t('Já aprovei, verificar') : t('Já paguei, verificar')}
          </button>
        </>
      )}

      {(etapa === 'expirado' || etapa === 'falhou') && (
        <div className="pagamento__caixa">
          <h2>{etapa === 'expirado' ? t('O pedido expirou') : t('O pagamento não foi concluído')}</h2>
          <p>{etapa === 'expirado' ? t('Não recebemos a confirmação a tempo.') : t('O pedido foi recusado ou cancelado.')}{' '}{t('Nenhum valor foi cobrado.')}</p>
          <button type="button" className="botao botao--amarelo" onClick={() => { setPagamento(null); setErro(''); setEtapa('metodo'); }}>{t('Tentar novamente')}</button>
        </div>
      )}
    </div>
  );
}
