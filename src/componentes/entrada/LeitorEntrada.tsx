'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ErroApi, mensagemDeErro, pedirApi } from '@/servicos/api';
import { useIdioma, useT } from '@/i18n/cliente';

interface Resumo { evento: string; total: number; entraram: number; porTipo: { nome: string; total: number; entraram: number }[] }
interface Leitura { id: number; ok: boolean; titulo: string; detalhe: string; hora: string }

const PAUSA_APOS_LEITURA_MS = 2200;

/** Leitor de códigos QR na porta: lê com a câmara (ou código escrito), confirma o ingresso e invalida-o no mesmo passo. */
export function LeitorEntrada({ eventoId }: { eventoId: string }) {
  const tr = useT(); const idioma = useIdioma();
  const video = useRef<HTMLVideoElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const corrente = useRef<MediaStream | null>(null);
  const quadro = useRef(0);
  const pausadoAte = useRef(0);
  const ocupado = useRef(false);
  const ultimo = useRef({ codigo: '', quando: 0 });

  const [aLer, setALer] = useState(false);
  const [erroCamara, setErroCamara] = useState('');
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [leituras, setLeituras] = useState<Leitura[]>([]);
  const [ultimaLeitura, setUltimaLeitura] = useState<Leitura | null>(null);
  const [manual, setManual] = useState('');
  const [aForcar, setAForcar] = useState('');

  const actualizarResumo = useCallback(async () => {
    try { setResumo(await pedirApi<Resumo>(`/api/gestao/eventos/${eventoId}/entrada`)); } catch { /* o resumo é só informativo */ }
  }, [eventoId]);
  useEffect(() => { actualizarResumo(); }, [actualizarResumo]);

  const validar = useCallback(async (codigo: string, forcar = false) => {
    ocupado.current = true;
    setAForcar('');
    let leitura: Leitura;
    try {
      const r = await pedirApi<{ evento: string; tipo: string; codigo: string }>('/api/ingressos/validar', { metodo: 'POST', corpo: { codigo, eventoId, forcar } });
      leitura = { id: Date.now(), ok: true, titulo: tr('ENTRADA AUTORIZADA'), detalhe: tr('Ingresso {tipo} · {codigo}', { tipo: r.tipo, codigo: r.codigo }), hora: new Date().toLocaleTimeString(idioma === 'en' ? 'en-GB' : idioma) };
      navigator.vibrate?.(120);
      actualizarResumo();
    } catch (e) {
      if (e instanceof ErroApi && e.campos?.forcar) setAForcar(codigo);
      leitura = { id: Date.now(), ok: false, titulo: e instanceof ErroApi && e.estado === 409 && !e.campos?.forcar ? tr('JÁ UTILIZADO') : tr('NÃO AUTORIZADO'), detalhe: mensagemDeErro(e), hora: new Date().toLocaleTimeString(idioma === 'en' ? 'en-GB' : idioma) };
      navigator.vibrate?.([80, 60, 80]);
    }
    setUltimaLeitura(leitura);
    setLeituras((l) => [leitura, ...l].slice(0, 12));
    pausadoAte.current = Date.now() + PAUSA_APOS_LEITURA_MS;
    ocupado.current = false;
  }, [eventoId, actualizarResumo, tr, idioma]);

  const parar = useCallback(() => {
    cancelAnimationFrame(quadro.current);
    corrente.current?.getTracks().forEach((t) => t.stop());
    corrente.current = null;
    setALer(false);
  }, []);
  useEffect(() => parar, [parar]);

  async function iniciar() {
    setErroCamara('');
    if (!navigator.mediaDevices?.getUserMedia) return setErroCamara(tr('Este navegador não permite usar a câmara. Escreva o código à mão.'));
    try {
      const jsQR = (await import('jsqr')).default;
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
      corrente.current = stream;
      const v = video.current!;
      v.srcObject = stream;
      await v.play();
      setALer(true);
      const c = tela.current!;
      const ctx = c.getContext('2d', { willReadFrequently: true })!;
      const ciclo = () => {
        quadro.current = requestAnimationFrame(ciclo);
        if (ocupado.current || Date.now() < pausadoAte.current || v.readyState < 2 || !v.videoWidth) return;
        const escala = Math.min(1, 640 / v.videoWidth);
        c.width = Math.round(v.videoWidth * escala);
        c.height = Math.round(v.videoHeight * escala);
        ctx.drawImage(v, 0, 0, c.width, c.height);
        const r = jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' });
        if (!r?.data) return;
        // O mesmo QR à frente da câmara não deve ser lido duas vezes seguidas.
        if (r.data === ultimo.current.codigo && Date.now() - ultimo.current.quando < 6000) return;
        ultimo.current = { codigo: r.data, quando: Date.now() };
        validar(r.data);
      };
      ciclo();
    } catch (e) {
      parar();
      setErroCamara(e instanceof DOMException && e.name === 'NotAllowedError'
        ? tr('Sem permissão para usar a câmara. Permita o acesso nas definições do navegador ou escreva o código à mão.')
        : tr('Não foi possível abrir a câmara. Escreva o código à mão.'));
    }
  }

  function aoSubmeter(e: FormEvent) {
    e.preventDefault();
    if (manual.trim() && !ocupado.current) { validar(manual.trim()); setManual(''); }
  }

  return (
    <div className="entrada">
      {resumo && (
        <div className="entrada__resumo" aria-live="polite">
          <p><strong>{resumo.entraram}</strong> de <strong>{resumo.total}</strong>{' '}{tr('ingressos já entraram')}</p>
          <progress max={Math.max(resumo.total, 1)} value={resumo.entraram} />
          {resumo.porTipo.length > 1 && <ul>{resumo.porTipo.map((t) => <li key={t.nome}>{t.nome}: {t.entraram}/{t.total}</li>)}</ul>}
        </div>
      )}

      <div className="entrada__camara" hidden={!aLer}>
        <video ref={video} playsInline muted />
        <span className="entrada__mira" aria-hidden="true" />
      </div>
      <canvas ref={tela} hidden />

      {!aLer
        ? <button type="button" className="botao botao--verde botao--largo" onClick={iniciar}>{tr('Abrir leitor de QR')}</button>
        : <button type="button" className="botao botao--contorno" onClick={parar}>{tr('Parar leitor')}</button>}
      {erroCamara && <em role="alert">{erroCamara}</em>}

      {ultimaLeitura && (
        <div className={`entrada__resultado ${ultimaLeitura.ok ? 'entrada__resultado--ok' : 'entrada__resultado--erro'}`} role="status" aria-live="assertive">
          <strong>{ultimaLeitura.titulo}</strong>
          <span>{ultimaLeitura.detalhe}</span>
        </div>
      )}

      {aForcar && <button type="button" className="botao botao--vermelho" onClick={() => validar(aForcar, true)}>{tr('Autorizar mesmo assim (fica registado)')}</button>}

      <form className="entrada__manual" onSubmit={aoSubmeter}>
        <label className="campo"><span>{tr('Ou escreva o código do ingresso')}</span>
          <input value={manual} onChange={(e) => setManual(e.target.value)} placeholder={tr('BLT-XXXXXXXXXX')} autoCapitalize="characters" autoComplete="off" />
        </label>
        <button type="submit" className="botao botao--amarelo" disabled={!manual.trim()}>{tr('Validar')}</button>
      </form>

      {leituras.length > 0 && (
        <section className="entrada__historico">
          <h2>{tr('Últimas leituras')}</h2>
          <ul>{leituras.map((l) => <li key={l.id} className={l.ok ? 'ok' : 'erro'}><span>{l.hora}</span> {l.titulo} — {l.detalhe}</li>)}</ul>
        </section>
      )}
    </div>
  );
}
