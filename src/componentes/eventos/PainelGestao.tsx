'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Modal } from '@/componentes/ui/Modal';
import { ErroApi, mensagemDeErro, pedirApi } from '@/servicos/api';
import type { Evento } from '@/tipos';
import { formatarDataBarras, formatarKz } from '@/utilitarios/formatar';
import { resumoVendas } from '@/utilitarios/eventos';
import { emailValido } from '@/utilitarios/validacao';
import { useIdioma, useT } from '@/i18n/cliente';

export function PainelGestao({ evento, categoria }: { evento: Evento; categoria: string }) {
  const idioma = useIdioma(); const tr = useT();
  const router = useRouter();
  const [modal, setModal] = useState<'encerrar' | 'oferecer' | null>(null);
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [aTrabalhar, setATrabalhar] = useState(false);

  const base = `/api/gestao/eventos/${evento.id}`;
  const encerradas = evento.vendasEncerradas;
  const { porTipo, totalVendido, previsao } = resumoVendas(evento);
  const variosLocais = new Set(evento.sessoes.map((s) => s.local)).size > 1;
  const publicado = evento.estado === 'PUBLICADO';

  async function alterarVendas(encerrar: boolean) {
    setATrabalhar(true);
    setErro('');
    try {
      await pedirApi(`${base}/vendas`, { metodo: 'PATCH', corpo: { encerradas: encerrar } });
      setModal(null);
      router.refresh();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setATrabalhar(false);
    }
  }

  async function oferecer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const email = String(dados.get('email') ?? '');
    if (!emailValido(email)) return setErro(tr('Indique um email válido.'));
    setATrabalhar(true);
    setErro('');
    try {
      await pedirApi(`${base}/ofertas`, {
        metodo: 'POST', corpo: { tipoId: String(dados.get('tipo')), quantidade: Number(dados.get('quantidade')), email },
      });
      setMensagem(tr('{valor} ingresso(s) enviado(s) para {email}.', { valor: dados.get('quantidade'), email }));
      setModal(null);
      router.refresh();
    } catch (err) {
      setErro(err instanceof ErroApi ? err.message : mensagemDeErro(err));
    } finally {
      setATrabalhar(false);
    }
  }

  return (
    <div className="gestao">
      <dl className="gestao__detalhes">
        <div><dt>{tr('Organizador:')}</dt><dd>{evento.organizador.nome}</dd></div>
        <div><dt>{tr('Nome do evento:')}</dt><dd>{evento.titulo}</dd></div>
        {!variosLocais && <div><dt>{tr('Local:')}</dt><dd>{tr(evento.local)}</dd></div>}
        {evento.sessoes.length <= 1 && (
          <>
            <div><dt>{tr('Categoria:')}</dt><dd>{tr(categoria)}</dd></div>
            <div><dt>{tr('Formato:')}</dt><dd>{tr(evento.formato)}</dd></div>
          </>
        )}
        <div>
          <dt>{tr('Data & Horário:')}</dt>
          <dd className="gestao__dias">
            {evento.sessoes.map((s, i) => (
              <span key={`${s.data}-${s.horaInicio}-${i}`}>
                <strong>{evento.sessoes.length > 1 ? tr('Sessão {n}', { n: i + 1 }) : tr('Sessão')}</strong>
                {formatarDataBarras(s.data)}<br />{s.horaInicio} - {s.horaFim}
                {variosLocais && <><br /><em className="gestao__local">{s.local}</em></>}
                {evento.sessoes.length > 1 && <><br /><em className="gestao__local">{tr(s.categoriaNome)} · {tr(s.formato)}</em></>}
              </span>
            ))}
          </dd>
        </div>
      </dl>

      <div className="gestao__vendas">
        {evento.estado === 'PENDENTE' && <p className="aviso">{tr('Este evento aguarda aprovação da equipa Billet. Ainda não está visível nem à venda.')}</p>}
        {evento.estado === 'RECUSADO' && <p className="aviso">{tr('Evento não aprovado. Motivo:')}{' '}{evento.motivoRecusa ?? tr('não indicado')}.</p>}
        {evento.estado === 'ARQUIVADO' && <p className="aviso">{tr('Este evento foi arquivado e já não está à venda.')}</p>}
        <div className="gestao__tipos">
          {evento.ingressos.map((t) => (
            <div key={t.id} className="gestao__tipo">
              <span className="pilula">{t.nome}</span>
              <span className="pilula"><b>{t.disponiveis}</b> <span>{tr('Lugares')}</span></span>
            </div>
          ))}
        </div>
        <ul className="gestao__valores">
          {porTipo.map(({ tipo, total }) => <li key={tipo.id}>{tipo.nome}: <strong>{formatarKz(total, idioma)}</strong></li>)}
        </ul>
        <p className="gestao__total">{tr('Total Vendido:')}{' '}<strong>{formatarKz(totalVendido, idioma)}</strong></p>
        <p className="gestao__total">{tr('Previsão de Venda:')}{' '}<strong>{formatarKz(previsao, idioma)}</strong></p>
        {encerradas && <p className="aviso">{tr('As vendas estão encerradas.')}</p>}
        {mensagem && <p className="aviso aviso--sucesso" role="status">{mensagem}</p>}
        {erro && !modal && <em role="alert">{erro}</em>}

        <div className="compra__accoes">
          {encerradas
            ? <button type="button" className="botao botao--verde" disabled={aTrabalhar || !publicado} onClick={() => alterarVendas(false)}>{tr('Reabrir as vendas')}</button>
            : <button type="button" className="botao botao--vermelho" disabled={!publicado} onClick={() => { setErro(''); setModal('encerrar'); }}>{tr('Encerrar as vendas')}</button>}
          <details className="relatorio-menu">
            <summary className="botao botao--cinza">{tr('Gerar relatório')}</summary>
            <div className="relatorio-menu__lista">
              {([['pdf', 'PDF'], ['xlsx', 'Excel (.xlsx)'], ['csv', 'CSV']] as const).map(([formato, rotulo]) => (
                <a key={formato} href={`${base}/relatorio?formato=${formato}`} download
                  onClick={(e) => e.currentTarget.closest('details')?.removeAttribute('open')}>{rotulo}</a>
              ))}
            </div>
          </details>
          <button type="button" className="botao botao--verde-claro" disabled={!publicado} onClick={() => { setErro(''); setModal('oferecer'); }}>{tr('Oferecer ingresso')}</button>
        </div>
        <div className="compra__accoes gestao__porta">
          {publicado
            ? <Link href={`/vender/gerir/${evento.id}/entrada`} className="botao botao--verde">{tr('Entrada')}</Link>
            : <span className="botao botao--verde botao--inactivo" aria-disabled="true">{tr('Entrada')}</span>}
          {publicado
            ? <Link href={`/vender/gerir/${evento.id}/porta`} className="botao botao--amarelo">{tr('Comprar na porta')}</Link>
            : <span className="botao botao--amarelo botao--inactivo" aria-disabled="true">{tr('Comprar na porta')}</span>}
        </div>
      </div>

      {modal === 'encerrar' && (
        <Modal titulo={tr('Encerrar as vendas?')} aoFechar={() => setModal(null)}>
          <p>{tr('Os compradores deixam de poder adquirir ingressos para este evento. Pode reabrir as vendas quando quiser.')}</p>
          {erro && <em role="alert">{erro}</em>}
          <div className="compra__accoes">
            <button type="button" className="botao botao--vermelho" disabled={aTrabalhar} onClick={() => alterarVendas(true)}>{tr('Encerrar as vendas')}</button>
            <button type="button" className="botao botao--contorno" onClick={() => setModal(null)}>{tr('Cancelar')}</button>
          </div>
        </Modal>
      )}

      {modal === 'oferecer' && (
        <Modal titulo={tr('Oferecer ingresso')} aoFechar={() => setModal(null)}>
          <form onSubmit={oferecer} className="formulario-simples">
            <label className="campo"><span>{tr('Tipo de ingresso')}</span>
              <select name="tipo">{evento.ingressos.map((t) => <option key={t.id} value={t.id} disabled={t.disponiveis === 0}>{tr('{nome} ({disponiveis} disponíveis)', { nome: t.nome, disponiveis: t.disponiveis })}</option>)}</select>
            </label>
            <label className="campo"><span>{tr('Quantidade')}</span><input name="quantidade" type="number" min={1} defaultValue={1} /></label>
            <label className="campo"><span>{tr('Email do destinatário')}</span><input name="email" type="email" /></label>
            {erro && <em role="alert">{erro}</em>}
            <div className="compra__accoes">
              <button type="submit" className="botao botao--verde" disabled={aTrabalhar}>{aTrabalhar ? tr('A enviar…') : tr('Oferecer')}</button>
              <button type="button" className="botao botao--contorno" onClick={() => setModal(null)}>{tr('Cancelar')}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
