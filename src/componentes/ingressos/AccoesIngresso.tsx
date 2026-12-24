'use client';

import { useEffect, useState } from 'react';
import type { Ingresso } from '@/tipos';
import { ligacaoWhatsAppBilhetes } from '@/utilitarios/bilhete';
import { formatarPeriodoExtenso } from '@/utilitarios/formatar';
import { useIdioma, useT } from '@/i18n/cliente';

type Accao = 'png' | 'pdf' | 'partilhar';

/** Guardar o ingresso como imagem ou PDF e partilhá-lo. O código de exportação só é descarregado quando se carrega num botão. */
export function AccoesIngresso({ ingresso: i }: { ingresso: Ingresso }) {
  const idioma = useIdioma(); const t = useT();
  const [ocupado, setOcupado] = useState<Accao | null>(null);
  const [erro, setErro] = useState('');
  const [partilhaNativa, setPartilhaNativa] = useState(false);

  useEffect(() => {
    import('@/utilitarios/exportarIngresso').then((m) => setPartilhaNativa(m.podePartilharFicheiros())).catch(() => {});
  }, []);

  const ligacao = typeof window === 'undefined' ? '' : `${window.location.origin}/evento/${i.eventoId}`;
  const resumo = t('O meu ingresso para {titulo} — {periodo}, {horario}, {local}.', { titulo: i.titulo, periodo: formatarPeriodoExtenso(i.dataInicio, i.dataFim, idioma), horario: t(i.horario), local: t(i.local) });

  async function executar(accao: Accao) {
    setErro('');
    setOcupado(accao);
    try {
      const m = await import('@/utilitarios/exportarIngresso');
      if (accao === 'pdf') {
        m.descarregar(await m.gerarPdf(i, idioma), m.nomeFicheiro(i, 'pdf'));
      } else if (accao === 'png') {
        m.descarregar(await m.gerarPng(i, idioma), m.nomeFicheiro(i, 'png'));
      } else {
        await m.partilharFicheiro(await m.gerarPng(i, idioma), m.nomeFicheiro(i, 'png'), t('Ingresso {titulo}', { titulo: i.titulo }), `${resumo}\n${ligacao}`);
      }
    } catch (e) {
      // Fechar a folha de partilhar não é um erro.
      if (!(e instanceof DOMException && e.name === 'AbortError')) setErro(e instanceof Error ? e.message : t('Não foi possível exportar o ingresso.'));
    } finally {
      setOcupado(null);
    }
  }

  const texto = encodeURIComponent(`${resumo}\n${ligacao}`);
  const origem = typeof window === 'undefined' ? '' : window.location.origin;
  const whatsapp = ligacaoWhatsAppBilhetes(origem, [{ codigo: i.codigo, evento: i.titulo, tipo: i.tipoNome }], undefined, idioma);

  return (
    <section className="accoes-ingresso" aria-label={t('Guardar e partilhar o ingresso')}>
      <h3>{t('Guardar e partilhar')}</h3>
      <div className="accoes-ingresso__botoes">
        <button type="button" className="botao botao--amarelo" disabled={ocupado !== null} onClick={() => executar('png')}>
          {ocupado === 'png' ? t('A criar…') : t('Imagem (PNG)')}
        </button>
        <button type="button" className="botao botao--amarelo" disabled={ocupado !== null} onClick={() => executar('pdf')}>
          {ocupado === 'pdf' ? t('A criar…') : 'PDF'}
        </button>
      </div>
      <a className="botao botao--verde" href={whatsapp} target="_blank" rel="noopener noreferrer">{t('Enviar por WhatsApp')}</a>
      <p className="accoes-ingresso__nota">{t('Abre o WhatsApp com a ligação do bilhete: quem a receber vê o código QR e entra com ele.')}</p>
      {partilhaNativa ? (
        <button type="button" className="botao accoes-ingresso__partilhar" disabled={ocupado !== null} onClick={() => executar('partilhar')}>
          {ocupado === 'partilhar' ? t('A preparar…') : t('Partilhar (WhatsApp, email…)')}
        </button>
      ) : (
        <>
          <div className="accoes-ingresso__botoes">
            <a className="botao botao--contorno-escuro" href={`mailto:?subject=${encodeURIComponent(t('Ingresso: {titulo}', { titulo: i.titulo }))}&body=${texto}`}>Email</a>
          </div>
        </>
      )}
      {erro && <p className="accoes-ingresso__erro" role="alert">{erro}</p>}
    </section>
  );
}
