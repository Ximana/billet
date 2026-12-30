'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useCarrinho } from '@/contextos/CarrinhoContexto';
import { useSessao } from '@/contextos/SessaoContexto';
import { ligacaoWhatsAppBilhetes, type BilheteResumo } from '@/utilitarios/bilhete';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import type { MetodoPagamento, Pagamento } from '@/tipos';
import { formatarKz, formatarTempo } from '@/utilitarios/formatar';
import { telemovelValido } from '@/utilitarios/validacao';
import { useIdioma, useT } from '@/i18n/cliente';
import { AceitarTermos } from '@/componentes/legal/AceitarTermos';

type Etapa = 'metodo' | 'a-pagar' | 'confirmado' | 'expirado' | 'falhou';

export function FluxoPagamento() {
  const idioma = useIdioma(); const t = useT();
  const router = useRouter();
  const { itens, carregado, compraDirecta, limpar, definirCompraDirecta } = useCarrinho();
  const origem = compraDirecta ? 'directa' : 'carrinho';
  const itensPagar = compraDirecta ?? itens;
  const totalEstimado = itensPagar.reduce((s, i) => s + i.preco * i.quantidade, 0);

  const gratis = itensPagar.length > 0 && totalEstimado === 0;
  const [etapa, setEtapa] = useState<Etapa>('metodo');
  const [metodo, setMetodo] = useState<MetodoPagamento>('MULTICAIXA_EXPRESS');
  const [telemovel, setTelemovel] = useState('');
  const [erro, setErro] = useState('');
  const [aceita, setAceita] = useState(false);
  const [aTrabalhar, setATrabalhar] = useState(false);
  const [pagamento, setPagamento] = useState<Pagamento | null>(null);
  const [restante, setRestante] = useState(0);
  const concluido = useRef(false);
  const { utilizador } = useSessao();
  const pedidoId = useRef('');
  const [bilhetes, setBilhetes] = useState<BilheteResumo[]>([]);

  const concluir = useCallback(() => {
    if (concluido.current) return;
    concluido.current = true;
    if (origem === 'carrinho') limpar();
    else definirCompraDirecta(null);
    setEtapa('confirmado');
    pedirApi<BilheteResumo[]>(`/api/pedidos/${pedidoId.current}/ingressos`).then(setBilhetes).catch(() => {});
  }, [origem, limpar, definirCompraDirecta]);

  const verificar = useCallback(async (silencioso = false) => {
    if (!pagamento) return;
    if (!silencioso) setATrabalhar(true);
    try {
      const actual = await pedirApi<Pagamento>(`/api/pagamentos/${pagamento.id}`);
      if (actual.estado === 'CONFIRMADO') concluir();
      else if (actual.estado === 'FALHADO') setEtapa('falhou');
      else if (actual.estado === 'EXPIRADO' || actual.estado === 'CANCELADO') setEtapa('expirado');
      else if (!silencioso) setErro(t('Ainda não recebemos a confirmação. Aprove o pedido e tente novamente.'));
    } catch (e) {
      if (!silencioso) setErro(mensagemDeErro(e));
    } finally {
      if (!silencioso) setATrabalhar(false);
    }
  }, [pagamento, concluir, t]);

  // Contagem decrescente e consulta periódica enquanto aguarda o pagamento.
  useEffect(() => {
    if (etapa !== 'a-pagar' || !pagamento) return;
    const fim = new Date(pagamento.expiraEm).getTime();
    const relogio = setInterval(() => setRestante(Math.max(Math.round((fim - Date.now()) / 1000), 0)), 1000);
    // Não consulta o servidor com o separador em segundo plano; ao voltar, verifica logo.
    const consulta = setInterval(() => { if (!document.hidden) verificar(true); }, 4000);
    const aoVoltar = () => { if (!document.hidden) verificar(true); };
    document.addEventListener('visibilitychange', aoVoltar);
    setRestante(Math.max(Math.round((fim - Date.now()) / 1000), 0));
    return () => { clearInterval(relogio); clearInterval(consulta); document.removeEventListener('visibilitychange', aoVoltar); };
  }, [etapa, pagamento, verificar]);

  useEffect(() => {
    if (etapa === 'a-pagar' && restante === 0 && pagamento) verificar(true);
  }, [etapa, restante, pagamento, verificar]);

  async function iniciar() {
    setErro('');
    if (!gratis && metodo === 'MULTICAIXA_EXPRESS' && !telemovelValido(telemovel)) {
      return setErro(t('Indique um número válido (9 dígitos, começa por 9).'));
    }
    if (!aceita) return setErro(t('Tem de aceitar os termos para continuar.'));
    setATrabalhar(true);
    try {
      const pedido = await pedirApi<{ id: string }>('/api/pedidos', {
        metodo: 'POST',
        corpo: { aceitaTermos: true, itens: itensPagar.map(({ eventoId, tipoId, quantidade }) => ({ eventoId, tipoId, quantidade })) },
      });
      pedidoId.current = pedido.id;
      const criado = await pedirApi<Pagamento>('/api/pagamentos', {
        metodo: 'POST',
        corpo: !gratis && metodo === 'MULTICAIXA_EXPRESS'
          ? { pedidoId: pedido.id, metodo, telemovel: telemovel.replace(/\s/g, '') }
          : { pedidoId: pedido.id, metodo: 'REFERENCIA' },
      });
      setPagamento(criado);
      if (criado.estado === 'CONFIRMADO') concluir();
      else setEtapa('a-pagar');
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setATrabalhar(false);
    }
  }

  if (etapa === 'confirmado') {
    return (
      <div className="pagamento-confirmado">
        <p className="titulo-grande" aria-hidden="true" style={{ justifySelf: 'start' }}>PAGAMENTO</p>
        <span className="pagamento-confirmado__selo">
          <svg viewBox="0 0 100 100" fill="none" stroke="#ffd21f" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M16.5 40.5A36 36 0 1 1 14 55" /><path d="m33 52 17 17 24-26" />
          </svg>
        </span>
        <h2>{gratis || pagamento?.montante === 0 ? t('Ingressos emitidos') : t('Pagamento confirmado')}</h2>
        <p>{t('Bom proveito! Enviámos os ingressos com o código QR para o seu email.')}</p>
        {bilhetes.length > 0 && (
          <a className="botao botao--verde" target="_blank" rel="noopener noreferrer"
            href={ligacaoWhatsAppBilhetes(window.location.origin, bilhetes, utilizador?.contacto, idioma)}>{t('Receber também no WhatsApp')}</a>
        )}
        <button type="button" className="botao botao--amarelo" onClick={() => { router.push('/meus-ingressos'); router.refresh(); }}>{t('Concluir')}</button>
      </div>
    );
  }

  if (!carregado) return <p className="vazio">{t('A carregar…')}</p>;
  if (itensPagar.length === 0 && etapa === 'metodo') {
    return <p className="vazio">{t('Não há ingressos para pagar.')}{' '}<Link href="/categorias">{t('Explorar eventos')}</Link></p>;
  }

  const expressa = pagamento?.metodo === 'MULTICAIXA_EXPRESS';

  return (
    <div className={`pagamento${etapa === 'metodo' ? '' : ' pagamento--a-pagar'}`}>
      <div>
        {etapa !== 'metodo' && <p className="titulo-grande" aria-hidden="true">PAGAMENTO</p>}
        <p className={`pagamento__total${etapa === 'metodo' ? '' : ' pagamento__total--simples'}`}>{t('Total de Compra:')}{' '}<strong>{formatarKz(pagamento?.montante ?? totalEstimado, idioma)}</strong></p>
        {etapa === 'a-pagar' && pagamento && <p className="pagamento__metodo">{expressa ? 'Multicaixa Express' : t('Pagamento por referência')}</p>}

        {etapa === 'metodo' && !gratis && (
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
          </>
        )}

        {etapa === 'a-pagar' && pagamento && expressa && (
          <div className="pagamento__caixa">
            <span className="pagamento__pontos" aria-hidden="true"><i /><i /><i /></span>
            <h2>{t('Aprove o pagamento no Multicaixa Express')}</h2>
            <p>{t('Enviámos um pedido de pagamento de {valor} para o número {telemovel}.', { valor: formatarKz(pagamento.montante, idioma), telemovel })}</p>
            <span className="pagamento__tempo">{t('Expira em {valor}', { valor: formatarTempo(restante) })}</span>
          </div>
        )}

        {etapa === 'a-pagar' && pagamento && !expressa && (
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

        {(etapa === 'expirado' || etapa === 'falhou') && (
          <div className="pagamento__caixa">
            <h2>{etapa === 'expirado' ? t('O pedido expirou') : t('O pagamento não foi concluído')}</h2>
            <p>{etapa === 'expirado' ? t('Não recebemos a confirmação a tempo.') : t('O pedido foi recusado ou cancelado.')}{' '}{t('Nenhum valor foi cobrado e os lugares foram libertados.')}</p>
            <button type="button" className="botao botao--amarelo" onClick={() => { setPagamento(null); setErro(''); setEtapa('metodo'); }}>{t('Tentar novamente')}</button>
          </div>
        )}
      </div>

      <div>
        {etapa === 'metodo' && (
          <>
            {!gratis && metodo === 'MULTICAIXA_EXPRESS' && (
              <label className="campo">
                <span>{t('Número associado ao Multicaixa Express')}</span>
                <input type="tel" inputMode="tel" placeholder={t('9XX XXX XXX')} value={telemovel} onChange={(e) => setTelemovel(e.target.value)} aria-invalid={!!erro} />
              </label>
            )}
            <AceitarTermos marcado={aceita} aoMudar={(v) => { setAceita(v); setErro(''); }} />
            {erro && <em role="alert">{erro}</em>}
            <button type="button" className="botao botao--verde botao--largo" onClick={iniciar} disabled={aTrabalhar}>
              {aTrabalhar ? t('A processar…') : gratis ? t('Obter ingressos') : t('Pagar')}
            </button>
          </>
        )}

        {etapa === 'a-pagar' && (
          <>
            <h2>{t('O que fazer?')}</h2>
            <ol className="passos">
              {(expressa
                ? ['Abre a notificação ou a app Multicaixa Express no teu telemóvel.', 'Confere o valor e confirma com o teu PIN.', 'Volta aqui, e faça a verificação.']
                : ['Vai a um ATM, ao Multicaixa Express ou ao Internet Banking.', 'Escolhe «Pagamentos por referência» e introduz a entidade, a referência e o montante.', 'Volta aqui, e faça a verificação.']
              ).map((p) => <li key={p}>{t(p)}</li>)}
            </ol>
            {erro && <em role="alert">{erro}</em>}
            <button type="button" className="botao botao--verde botao--largo" onClick={() => verificar()} disabled={aTrabalhar}>
              {aTrabalhar ? t('A verificar…') : expressa ? t('Já aprovei, verificar') : t('Já paguei, verificar')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
