'use client';

import QRCode from 'qrcode';
import { useCallback, useEffect, useRef, useState } from 'react';
import { mensagemDeErro, pedirApi } from '@/servicos/api';
import type { MetodoPagamento, Pagamento, TipoIngresso } from '@/tipos';
import { ligacaoWhatsAppBilhetes } from '@/utilitarios/bilhete';
import { formatarKz, formatarTempo } from '@/utilitarios/formatar';
import { emailValido, telemovelValido } from '@/utilitarios/validacao';

type Etapa = 'escolha' | 'pagamento' | 'a-pagar' | 'confirmado' | 'expirado' | 'falhou';
interface Venda { pedidoId: string; estado: string; total: number; email?: string; contacto?: string; ingressos: { codigo: string; tipo: string; usado: boolean }[] }

interface Props { eventoId: string; titulo: string; tipos: Pick<TipoIngresso, 'id' | 'nome' | 'preco' | 'disponiveis'>[] }

/** «Comprar na porta»: o organizador vende um ingresso ao vivo; confirmado o pagamento, a pessoa entra já ou recebe o QR. */
export function VendaPorta({ eventoId, titulo, tipos }: Props) {
  const [etapa, setEtapa] = useState<Etapa>('escolha');
  const [tipoId, setTipoId] = useState(tipos.find((t) => t.disponiveis > 0)?.id ?? '');
  const [quantidade, setQuantidade] = useState(1);
  const [email, setEmail] = useState('');
  const [contacto, setContacto] = useState('');
  const [metodo, setMetodo] = useState<MetodoPagamento>('MULTICAIXA_EXPRESS');
  const [telemovel, setTelemovel] = useState('');
  const [erro, setErro] = useState('');
  const [aTrabalhar, setATrabalhar] = useState(false);
  const [pedido, setPedido] = useState<{ id: string; total: number; expiraEm: string } | null>(null);
  const [pagamento, setPagamento] = useState<Pagamento | null>(null);
  const [restante, setRestante] = useState(0);
  const [venda, setVenda] = useState<Venda | null>(null);
  const [qrs, setQrs] = useState<Record<string, string>>({});
  const concluido = useRef(false);

  const tipo = tipos.find((t) => t.id === tipoId);
  const total = (tipo?.preco ?? 0) * quantidade;
  const base = `/api/gestao/eventos/${eventoId}/porta`;

  async function reservar() {
    setErro('');
    if (!tipo) return setErro('Escolha o tipo de ingresso.');
    if (!Number.isInteger(quantidade) || quantidade < 1) return setErro('Indique a quantidade.');
    if (quantidade > tipo.disponiveis) return setErro(`Só há ${tipo.disponiveis} lugares disponíveis neste tipo.`);
    if (email.trim() && !emailValido(email)) return setErro('Email inválido.');
    if (contacto.trim() && !telemovelValido(contacto)) return setErro('Contacto inválido (9 dígitos, começa por 9).');
    setATrabalhar(true);
    try {
      setPedido(await pedirApi(base, { metodo: 'POST', corpo: { tipoId, quantidade, email: email.trim(), contacto: contacto.replace(/\s/g, '') } }));
      if (!telemovel && contacto) setTelemovel(contacto);
      setEtapa('pagamento');
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setATrabalhar(false);
    }
  }

  async function pagar() {
    if (!pedido) return;
    setErro('');
    if (metodo === 'MULTICAIXA_EXPRESS' && !telemovelValido(telemovel)) return setErro('Indique o número do Multicaixa Express (9 dígitos, começa por 9).');
    setATrabalhar(true);
    try {
      const criado = await pedirApi<Pagamento>('/api/pagamentos', {
        metodo: 'POST',
        corpo: metodo === 'MULTICAIXA_EXPRESS' ? { pedidoId: pedido.id, metodo, telemovel: telemovel.replace(/\s/g, '') } : { pedidoId: pedido.id, metodo },
      });
      setPagamento(criado);
      setEtapa('a-pagar');
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setATrabalhar(false);
    }
  }

  const carregarVenda = useCallback(async (pedidoId: string) => {
    const v = await pedirApi<Venda>(`${base}/${pedidoId}`);
    setVenda(v);
    const mapa: Record<string, string> = {};
    for (const i of v.ingressos) mapa[i.codigo] = await QRCode.toDataURL(i.codigo, { margin: 1, width: 240 });
    setQrs(mapa);
  }, [base]);

  const verificar = useCallback(async (silencioso = false) => {
    if (!pagamento || !pedido || concluido.current) return;
    if (!silencioso) setATrabalhar(true);
    try {
      const actual = await pedirApi<Pagamento>(`/api/pagamentos/${pagamento.id}`);
      if (actual.estado === 'CONFIRMADO') {
        concluido.current = true;
        await carregarVenda(pedido.id);
        setEtapa('confirmado');
      } else if (actual.estado === 'FALHADO') setEtapa('falhou');
      else if (actual.estado === 'EXPIRADO' || actual.estado === 'CANCELADO') setEtapa('expirado');
      else if (!silencioso) setErro('Ainda não recebemos a confirmação do pagamento.');
    } catch (e) {
      if (!silencioso) setErro(mensagemDeErro(e));
    } finally {
      if (!silencioso) setATrabalhar(false);
    }
  }, [pagamento, pedido, carregarVenda]);

  useEffect(() => {
    if (etapa !== 'a-pagar' || !pagamento) return;
    const fim = new Date(pagamento.expiraEm).getTime();
    const calcular = () => setRestante(Math.max(Math.round((fim - Date.now()) / 1000), 0));
    calcular();
    const relogio = setInterval(calcular, 1000);
    const consulta = setInterval(() => { if (!document.hidden) verificar(true); }, 3000);
    return () => { clearInterval(relogio); clearInterval(consulta); };
  }, [etapa, pagamento, verificar]);

  async function entrarAgora() {
    if (!pedido) return;
    setErro('');
    setATrabalhar(true);
    try {
      await pedirApi(`${base}/${pedido.id}`, { metodo: 'POST', corpo: { accao: 'ENTRAR' } });
      await carregarVenda(pedido.id);
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setATrabalhar(false);
    }
  }

  function novaVenda() {
    concluido.current = false;
    setEtapa('escolha'); setPedido(null); setPagamento(null); setVenda(null); setQrs({}); setErro(''); setQuantidade(1); setEmail(''); setContacto(''); setTelemovel('');
  }

  if (etapa === 'confirmado' && venda) {
    const entrou = venda.ingressos.every((i) => i.usado);
    return (
      <div className="porta">
        <div className="porta__ok" role="status">
          <h2>Pagamento confirmado</h2>
          <p>{venda.ingressos.length} ingresso(s) · {formatarKz(venda.total)}</p>
        </div>
        {entrou ? (
          <p className="aviso aviso--sucesso" role="status">Entrada registada. Estes códigos QR já não são válidos.</p>
        ) : (
          <>
            <div className="compra__accoes">
              <button type="button" className="botao botao--verde" disabled={aTrabalhar} onClick={entrarAgora}>{aTrabalhar ? 'A registar…' : 'Entrar agora'}</button>
              <span className="porta__nota">ou guarde o QR para a pessoa entrar mais tarde:</span>
            </div>
            <ul className="porta__qrs">
              {venda.ingressos.map((i) => (
                <li key={i.codigo}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- QR gerado no navegador (data:) */}
                  {qrs[i.codigo] && <img src={qrs[i.codigo]} alt={`QR ${i.codigo}`} width={180} height={180} />}
                  <strong>{i.tipo}</strong>
                  <code>{i.codigo}</code>
                </li>
              ))}
            </ul>
            <div className="compra__accoes">
              <a className="botao botao--verde-claro" target="_blank" rel="noopener noreferrer"
                href={ligacaoWhatsAppBilhetes(window.location.origin, venda.ingressos.map((i) => ({ codigo: i.codigo, evento: titulo, tipo: i.tipo })), venda.contacto)}>
                Enviar por WhatsApp{venda.contacto ? '' : ' (escolher contacto)'}
              </a>
              <button type="button" className="botao botao--contorno" onClick={() => window.print()}>Imprimir</button>
            </div>
            {venda.email && <p className="porta__nota">Os ingressos também foram enviados para {venda.email}.</p>}
          </>
        )}
        {erro && <em role="alert">{erro}</em>}
        <button type="button" className="botao botao--amarelo" onClick={novaVenda}>Nova venda</button>
      </div>
    );
  }

  const expressa = (pagamento?.metodo ?? metodo) === 'MULTICAIXA_EXPRESS';
  return (
    <div className="porta">
      {etapa === 'escolha' && (
        <form className="formulario-simples" onSubmit={(e) => { e.preventDefault(); reservar(); }}>
          <label className="campo"><span>Tipo de ingresso</span>
            <select value={tipoId} onChange={(e) => setTipoId(e.target.value)}>
              {tipos.map((t) => <option key={t.id} value={t.id} disabled={t.disponiveis === 0}>{t.nome} — {formatarKz(t.preco)} ({t.disponiveis} disponíveis)</option>)}
            </select>
          </label>
          <label className="campo"><span>Quantidade</span>
            <input type="number" min={1} max={tipo?.disponiveis || 1} value={quantidade} onChange={(e) => setQuantidade(Number(e.target.value))} />
          </label>
          <label className="campo"><span>WhatsApp / contacto do comprador (opcional)</span>
            <input type="tel" inputMode="tel" value={contacto} onChange={(e) => setContacto(e.target.value)} placeholder="9XX XXX XXX" />
          </label>
          <label className="campo"><span>Email do comprador (opcional)</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="para receber o QR por email" />
          </label>
          <p className="porta__total">Total: <strong>{formatarKz(total)}</strong></p>
          {erro && <em role="alert">{erro}</em>}
          <button type="submit" className="botao botao--verde botao--largo" disabled={aTrabalhar || !tipo}>{aTrabalhar ? 'A reservar…' : 'Continuar para o pagamento'}</button>
        </form>
      )}

      {etapa === 'pagamento' && pedido && (
        <div className="formulario-simples">
          <p className="porta__total">{quantidade} × {tipo?.nome} · <strong>{formatarKz(pedido.total)}</strong></p>
          <fieldset className="metodos">
            <legend className="so-leitores">Método de pagamento</legend>
            <label className={`metodo${metodo === 'MULTICAIXA_EXPRESS' ? ' metodo--activo' : ''}`}>
              <span>Multicaixa Express</span>
              <input type="radio" name="metodo" checked={metodo === 'MULTICAIXA_EXPRESS'} onChange={() => setMetodo('MULTICAIXA_EXPRESS')} />
            </label>
            <label className={`metodo${metodo === 'REFERENCIA' ? ' metodo--activo' : ''}`}>
              <span>Pagamento por referência</span>
              <input type="radio" name="metodo" checked={metodo === 'REFERENCIA'} onChange={() => setMetodo('REFERENCIA')} />
            </label>
          </fieldset>
          {metodo === 'MULTICAIXA_EXPRESS' && (
            <label className="campo"><span>Número do comprador no Multicaixa Express</span>
              <input type="tel" inputMode="tel" placeholder="9XX XXX XXX" value={telemovel} onChange={(e) => setTelemovel(e.target.value)} />
            </label>
          )}
          {erro && <em role="alert">{erro}</em>}
          <button type="button" className="botao botao--verde botao--largo" onClick={pagar} disabled={aTrabalhar}>{aTrabalhar ? 'A processar…' : 'Pagar'}</button>
        </div>
      )}

      {etapa === 'a-pagar' && pagamento && (
        <div className="pagamento__caixa">
          {expressa ? (
            <>
              <h2>O comprador deve aprovar no Multicaixa Express</h2>
              <p>Enviámos um pedido de {formatarKz(pagamento.montante)} para o número {telemovel}.</p>
            </>
          ) : (
            <>
              <h2>Pagamento por referência</h2>
              <dl className="referencia">
                <div><dt>Entidade</dt><dd>{pagamento.entidade}</dd></div>
                <div><dt>Referência</dt><dd>{pagamento.referencia?.replace(/(\d{3})(?=\d)/g, '$1 ')}</dd></div>
                <div><dt>Montante</dt><dd>{formatarKz(pagamento.montante)}</dd></div>
              </dl>
            </>
          )}
          <span className="pagamento__tempo">Expira em {formatarTempo(restante)}</span>
          <p className="porta__nota">A confirmação aparece aqui sozinha.</p>
          {erro && <em role="alert">{erro}</em>}
          <button type="button" className="botao botao--verde botao--largo" onClick={() => verificar()} disabled={aTrabalhar}>{aTrabalhar ? 'A verificar…' : 'Verificar pagamento'}</button>
        </div>
      )}

      {(etapa === 'expirado' || etapa === 'falhou') && (
        <div className="pagamento__caixa">
          <h2>{etapa === 'expirado' ? 'O pedido expirou' : 'O pagamento não foi concluído'}</h2>
          <p>Nenhum valor foi cobrado e os lugares foram libertados.</p>
          <button type="button" className="botao botao--amarelo" onClick={novaVenda}>Tentar novamente</button>
        </div>
      )}
    </div>
  );
}
