'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { pedirApi } from '@/servicos/api';
import type { Evento, Ingresso } from '@/tipos';
import { formatarPeriodoExtenso } from '@/utilitarios/formatar';
import { Gaveta } from '@/componentes/ui/Gaveta';
import { AccoesIngresso } from './AccoesIngresso';
import { useIdioma, useT } from '@/i18n/cliente';

type Detalhe = { estado: 'a-carregar' } | { estado: 'indisponivel' } | { estado: 'pronto'; evento: Evento };

export function ListaIngressos({ ingressos }: { ingressos: Ingresso[] }) {
  const idioma = useIdioma(); const t = useT();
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
    return <p className="vazio">{t('Ainda não tem ingressos.')}{' '}<Link href="/categorias">{t('Explorar eventos')}</Link></p>;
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
              <p>{t(i.local)} · {formatarPeriodoExtenso(i.dataInicio, i.dataFim, idioma)}</p>
              <p>{t('{horario} · Ingresso {tipoNome}', { horario: i.horario, tipoNome: i.tipoNome })}{i.origem === 'OFERTA' ? t(' (oferta)') : ''}</p>
              <code>{i.codigo}</code>
              {i.usado && <p><strong>{t('Já utilizado')}</strong></p>}
            </div>
            {/* QR em SVG (≈2 KB), pedido só quando o cartão fica visível e guardado para sempre pelo navegador. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="ingresso__qr" src={`/api/ingressos/${i.codigo}/qr`} alt={t('QR do ingresso {codigo}', { codigo: i.codigo })}
              width={110} height={110} loading="lazy" decoding="async" />
          </li>
        ))}
      </ul>

      <Gaveta aberta={aberta} titulo={t('Detalhes do ingresso')} aoFechar={fechar}>
        {seleccionado && <DetalhesIngresso ingresso={seleccionado} detalhe={detalhe} />}
      </Gaveta>
    </>
  );
}

function DetalhesIngresso({ ingresso: i, detalhe }: { ingresso: Ingresso; detalhe: Detalhe }) {
  const idioma = useIdioma(); const t = useT();
  return (
    <>
      <section className={`gaveta__ingresso${i.usado ? ' gaveta__ingresso--usado' : ''}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/ingressos/${i.codigo}/qr`} alt={t('QR do ingresso {codigo}', { codigo: i.codigo })} width={200} height={200} decoding="async" />
        <code>{i.codigo}</code>
        <span className={`gaveta__estado${i.usado ? ' gaveta__estado--usado' : ''}`}>{i.usado ? t('Já utilizado') : t('Válido')}</span>
        <p>{t('Apresente este código à entrada do evento.')}</p>
      </section>

      <AccoesIngresso ingresso={i} />

      <h3>{t('Ingresso')}</h3>
      <dl className="gaveta__lista">
        <dt>{t('Tipo')}</dt><dd>{i.tipoNome}</dd>
        <dt>{t('Origem')}</dt><dd>{i.origem === 'OFERTA' ? t('Oferta') : t('Compra')}</dd>
      </dl>

      <h3>{i.titulo}</h3>
      <dl className="gaveta__lista">
        <dt>{t('Data')}</dt><dd>{formatarPeriodoExtenso(i.dataInicio, i.dataFim, idioma)}</dd>
        <dt>{t('Horário')}</dt><dd>{t(i.horario)}</dd>
        <dt>{t('Local')}</dt><dd>{t(i.local)}</dd>
        {detalhe.estado === 'pronto' && (
          <>
            {detalhe.evento.sessoes.length > 1 ? (
              <>
                <dt>{t('Sessões')}</dt>
                <dd>
                  {detalhe.evento.sessoes.map((s, k) => (
                    <span key={`${s.data}-${s.horaInicio}-${k}`} style={{ display: 'block' }}>
                      {formatarPeriodoExtenso(s.data, undefined, idioma)}, {s.horaInicio.replace(':', 'h')} - {s.horaFim.replace(':', 'h')}: {t(s.categoriaNome)} · {t(s.formato)} ({s.local})
                    </span>
                  ))}
                </dd>
              </>
            ) : (
              <>
                <dt>{t('Categoria')}</dt><dd>{detalhe.evento.categoriaNome}</dd>
                <dt>{t('Formato')}</dt><dd>{detalhe.evento.formato}</dd>
              </>
            )}
          </>
        )}
      </dl>

      {detalhe.estado === 'a-carregar' && (
        <div className="gaveta__carregar" role="status" aria-label={t('A carregar detalhes do evento')}>
          <span className="esqueleto" style={{ height: '.9rem', width: '100%', borderRadius: 8 }} />
          <span className="esqueleto" style={{ height: '.9rem', width: '90%', borderRadius: 8 }} />
          <span className="esqueleto" style={{ height: '.9rem', width: '65%', borderRadius: 8 }} />
        </div>
      )}

      {detalhe.estado === 'pronto' && (
        <>
          <h3>{t('Sobre o evento')}</h3>
          <p className="gaveta__texto">{detalhe.evento.descricao}</p>
          <h3>{t('Organizador')}</h3>
          <dl className="gaveta__lista">
            <dt>{t('Nome')}</dt><dd>{detalhe.evento.organizador.nome}</dd>
            <dt>Email</dt><dd><a href={`mailto:${detalhe.evento.organizador.email}`}>{detalhe.evento.organizador.email}</a></dd>
            <dt>{t('Contacto')}</dt><dd>{detalhe.evento.organizador.contacto}</dd>
          </dl>
          <Link href={`/evento/${i.eventoId}`} className="botao botao--amarelo gaveta__ligacao">{t('Ver página do evento')}</Link>
        </>
      )}

      {detalhe.estado === 'indisponivel' && (
        <p className="gaveta__texto gaveta__texto--suave">{t('Os restantes detalhes deste evento já não estão disponíveis online.')}</p>
      )}
    </>
  );
}
