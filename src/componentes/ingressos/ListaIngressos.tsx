'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { pedirApi } from '@/servicos/api';
import type { Evento, Ingresso } from '@/tipos';
import { formatarPeriodoExtenso } from '@/utilitarios/formatar';
import { Gaveta } from '@/componentes/ui/Gaveta';
import { AccoesIngresso } from './AccoesIngresso';

type Detalhe = { estado: 'a-carregar' } | { estado: 'indisponivel' } | { estado: 'pronto'; evento: Evento };

export function ListaIngressos({ ingressos }: { ingressos: Ingresso[] }) {
  const [seleccionado, setSeleccionado] = useState<Ingresso | null>(null);
  const [aberta, setAberta] = useState(false);
  const [detalhe, setDetalhe] = useState<Detalhe>({ estado: 'a-carregar' });
  // Detalhes do evento já pedidos: abrir o mesmo evento outra vez (ou outro ingresso do mesmo evento) não repete o pedido.
  const cache = useRef(new Map<string, Detalhe>());

  const abrir = (i: Ingresso) => {
    setSeleccionado(i);
    setAberta(true);
  };
  const fechar = useCallback(() => setAberta(false), []);

  // Só vai buscar os detalhes do evento quando o painel abre.
  useEffect(() => {
    if (!aberta || !seleccionado) return;
    const id = seleccionado.eventoId;
    const guardado = cache.current.get(id);
    if (guardado) {
      setDetalhe(guardado);
      return;
    }
    let activo = true;
    setDetalhe({ estado: 'a-carregar' });
    pedirApi<Evento>(`/api/eventos/${encodeURIComponent(id)}`)
      .then((evento) => ({ estado: 'pronto', evento }) as const)
      .catch(() => ({ estado: 'indisponivel' }) as const)
      .then((d) => {
        if (d.estado === 'pronto') cache.current.set(id, d);
        if (activo) setDetalhe(d);
      });
    return () => { activo = false; };
  }, [aberta, seleccionado]);

  if (ingressos.length === 0) {
    return <p className="vazio">Ainda não tem ingressos. <Link href="/categorias">Explorar eventos</Link></p>;
  }

  return (
    <>
      <ul className="ingressos">
        {ingressos.map((i) => (
          <li key={i.codigo} className={`ingresso${i.usado ? ' ingresso--usado' : ''}`}>
            <div>
              <h2>
                <button type="button" className="ingresso__abrir" aria-haspopup="dialog" onClick={() => abrir(i)}>{i.titulo}</button>
              </h2>
              <p>{i.local} · {formatarPeriodoExtenso(i.dataInicio, i.dataFim)}</p>
              <p>{i.horario} · Ingresso {i.tipoNome}{i.origem === 'OFERTA' ? ' (oferta)' : ''}</p>
              <code>{i.codigo}</code>
              {i.usado && <p><strong>Já utilizado</strong></p>}
            </div>
            {/* QR em SVG (≈2 KB), pedido só quando o cartão fica visível e guardado para sempre pelo navegador. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="ingresso__qr" src={`/api/ingressos/${i.codigo}/qr`} alt={`QR do ingresso ${i.codigo}`}
              width={110} height={110} loading="lazy" decoding="async" />
          </li>
        ))}
      </ul>

      <Gaveta aberta={aberta} titulo="Detalhes do ingresso" aoFechar={fechar}>
        {seleccionado && <DetalhesIngresso ingresso={seleccionado} detalhe={detalhe} />}
      </Gaveta>
    </>
  );
}

function DetalhesIngresso({ ingresso: i, detalhe }: { ingresso: Ingresso; detalhe: Detalhe }) {
  return (
    <>
      <section className={`gaveta__ingresso${i.usado ? ' gaveta__ingresso--usado' : ''}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/ingressos/${i.codigo}/qr`} alt={`QR do ingresso ${i.codigo}`} width={200} height={200} decoding="async" />
        <code>{i.codigo}</code>
        <span className={`gaveta__estado${i.usado ? ' gaveta__estado--usado' : ''}`}>{i.usado ? 'Já utilizado' : 'Válido'}</span>
        <p>Apresente este código à entrada do evento.</p>
      </section>

      <AccoesIngresso ingresso={i} />

      <h3>Ingresso</h3>
      <dl className="gaveta__lista">
        <dt>Tipo</dt><dd>{i.tipoNome}</dd>
        <dt>Origem</dt><dd>{i.origem === 'OFERTA' ? 'Oferta' : 'Compra'}</dd>
      </dl>

      <h3>{i.titulo}</h3>
      <dl className="gaveta__lista">
        <dt>Data</dt><dd>{formatarPeriodoExtenso(i.dataInicio, i.dataFim)}</dd>
        <dt>Horário</dt><dd>{i.horario}</dd>
        <dt>Local</dt><dd>{i.local}</dd>
        {detalhe.estado === 'pronto' && (
          <>
            {detalhe.evento.sessoes.length > 1 ? (
              <>
                <dt>Sessões</dt>
                <dd>
                  {detalhe.evento.sessoes.map((s, k) => (
                    <span key={`${s.data}-${s.horaInicio}-${k}`} style={{ display: 'block' }}>
                      {formatarPeriodoExtenso(s.data)}, {s.horaInicio.replace(':', 'h')} - {s.horaFim.replace(':', 'h')}: {s.categoriaNome} · {s.formato} ({s.local})
                    </span>
                  ))}
                </dd>
              </>
            ) : (
              <>
                <dt>Categoria</dt><dd>{detalhe.evento.categoriaNome}</dd>
                <dt>Formato</dt><dd>{detalhe.evento.formato}</dd>
              </>
            )}
          </>
        )}
      </dl>

      {detalhe.estado === 'a-carregar' && (
        <div className="gaveta__carregar" role="status" aria-label="A carregar detalhes do evento">
          <span className="esqueleto" style={{ height: '.9rem', width: '100%', borderRadius: 8 }} />
          <span className="esqueleto" style={{ height: '.9rem', width: '90%', borderRadius: 8 }} />
          <span className="esqueleto" style={{ height: '.9rem', width: '65%', borderRadius: 8 }} />
        </div>
      )}

      {detalhe.estado === 'pronto' && (
        <>
          <h3>Sobre o evento</h3>
          <p className="gaveta__texto">{detalhe.evento.descricao}</p>
          <h3>Organizador</h3>
          <dl className="gaveta__lista">
            <dt>Nome</dt><dd>{detalhe.evento.organizador.nome}</dd>
            <dt>Email</dt><dd><a href={`mailto:${detalhe.evento.organizador.email}`}>{detalhe.evento.organizador.email}</a></dd>
            <dt>Contacto</dt><dd>{detalhe.evento.organizador.contacto}</dd>
          </dl>
          <Link href={`/evento/${i.eventoId}`} className="botao botao--amarelo gaveta__ligacao">Ver página do evento</Link>
        </>
      )}

      {detalhe.estado === 'indisponivel' && (
        <p className="gaveta__texto gaveta__texto--suave">Os restantes detalhes deste evento já não estão disponíveis online.</p>
      )}
    </>
  );
}
