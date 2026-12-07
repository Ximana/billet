'use client';

import { useEffect, useState } from 'react';
import type { Ingresso } from '@/tipos';
import { formatarPeriodoExtenso } from '@/utilitarios/formatar';

type Accao = 'png' | 'pdf' | 'partilhar';

/** Guardar o ingresso como imagem ou PDF e partilhá-lo. O código de exportação só é descarregado quando se carrega num botão. */
export function AccoesIngresso({ ingresso: i }: { ingresso: Ingresso }) {
  const [ocupado, setOcupado] = useState<Accao | null>(null);
  const [erro, setErro] = useState('');
  const [partilhaNativa, setPartilhaNativa] = useState(false);

  useEffect(() => {
    import('@/utilitarios/exportarIngresso').then((m) => setPartilhaNativa(m.podePartilharFicheiros())).catch(() => {});
  }, []);

  const ligacao = typeof window === 'undefined' ? '' : `${window.location.origin}/evento/${i.eventoId}`;
  const resumo = `O meu ingresso para ${i.titulo} — ${formatarPeriodoExtenso(i.dataInicio, i.dataFim)}, ${i.horario}, ${i.local}.`;

  async function executar(accao: Accao) {
    setErro('');
    setOcupado(accao);
    try {
      const m = await import('@/utilitarios/exportarIngresso');
      if (accao === 'pdf') {
        m.descarregar(await m.gerarPdf(i), m.nomeFicheiro(i, 'pdf'));
      } else if (accao === 'png') {
        m.descarregar(await m.gerarPng(i), m.nomeFicheiro(i, 'png'));
      } else {
        await m.partilharFicheiro(await m.gerarPng(i), m.nomeFicheiro(i, 'png'), `Ingresso ${i.titulo}`, `${resumo}\n${ligacao}`);
      }
    } catch (e) {
      // Fechar a folha de partilhar não é um erro.
      if (!(e instanceof DOMException && e.name === 'AbortError')) setErro(e instanceof Error ? e.message : 'Não foi possível exportar o ingresso.');
    } finally {
      setOcupado(null);
    }
  }

  const texto = encodeURIComponent(`${resumo}\n${ligacao}`);

  return (
    <section className="accoes-ingresso" aria-label="Guardar e partilhar o ingresso">
      <h3>Guardar e partilhar</h3>
      <div className="accoes-ingresso__botoes">
        <button type="button" className="botao botao--amarelo" disabled={ocupado !== null} onClick={() => executar('png')}>
          {ocupado === 'png' ? 'A criar…' : 'Imagem (PNG)'}
        </button>
        <button type="button" className="botao botao--amarelo" disabled={ocupado !== null} onClick={() => executar('pdf')}>
          {ocupado === 'pdf' ? 'A criar…' : 'PDF'}
        </button>
      </div>
      {partilhaNativa ? (
        <button type="button" className="botao accoes-ingresso__partilhar" disabled={ocupado !== null} onClick={() => executar('partilhar')}>
          {ocupado === 'partilhar' ? 'A preparar…' : 'Partilhar (WhatsApp, email…)'}
        </button>
      ) : (
        <>
          <div className="accoes-ingresso__botoes">
            <a className="botao botao--contorno-escuro" href={`https://wa.me/?text=${texto}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            <a className="botao botao--contorno-escuro" href={`mailto:?subject=${encodeURIComponent(`Ingresso: ${i.titulo}`)}&body=${texto}`}>Email</a>
          </div>
          <p className="accoes-ingresso__nota">Estes atalhos enviam só o resumo e a ligação do evento. Para enviar o ingresso, guarde primeiro a imagem ou o PDF e anexe-o à mensagem.</p>
        </>
      )}
      {erro && <p className="accoes-ingresso__erro" role="alert">{erro}</p>}
    </section>
  );
}
