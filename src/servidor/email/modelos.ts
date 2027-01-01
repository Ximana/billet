import { EMPRESA } from '@/config/empresa';
import { formatarKz } from '@/utilitarios/formatar';
import type { Idioma } from '@/i18n/config';
import { traduzirFrase } from '@/i18n/traduzir';

/** Idioma do email que está a ser montado. A montagem é síncrona, por isso não há mistura entre pedidos. */
let idiomaEmUso: Idioma = 'pt-AO';

export function montarEm(idioma: Idioma, criar: (idioma: Idioma) => Mensagem): Mensagem {
  const anterior = idiomaEmUso;
  idiomaEmUso = idioma;
  try {
    return criar(idioma);
  } finally {
    idiomaEmUso = anterior;
  }
}

/** Frases já preenchidas são reconhecidas pelos padrões do dicionário; os montantes seguem o idioma. */
function tr(texto: string): string {
  const s = traduzirFrase(idiomaEmUso, texto);
  if (idiomaEmUso !== 'en') return s;
  return s.replace(/(\d{1,3}(?:\.\d{3})*),(\d{2}) Kz/g, (_, inteiro: string, decimais: string) => `${inteiro.replace(/\./g, ',')}.${decimais} Kz`);
}

export interface Anexo { nome: string; cid: string; tipo: string; base64: string }
export interface Mensagem { assunto: string; html: string; texto: string; anexos?: Anexo[] }

const urlBase = () => (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
export const ligacao = (caminho: string) => `${urlBase()}${caminho}`;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

interface Corpo {
  titulo: string;
  linhas: string[];
  accao?: { rotulo: string; url: string };
  extraHtml?: string;
  extraTexto?: string;
}

/** Moldura comum a todos os emails (HTML com tabelas e estilos inline, compatível com clientes de email). */
function moldura(original: Corpo): { html: string; texto: string } {
  const c: Corpo = {
    ...original,
    titulo: tr(original.titulo),
    linhas: original.linhas.map(tr),
    accao: original.accao && { ...original.accao, rotulo: tr(original.accao.rotulo) },
  };
  const paragrafos = c.linhas
    .map((l) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.5;color:#1b1d22">${esc(l)}</p>`)
    .join('');
  const botao = c.accao
    ? `<p style="margin:24px 0 8px"><a href="${esc(c.accao.url)}" style="background:#fdca00;color:#000;text-decoration:none;padding:12px 28px;border-radius:999px;font-weight:600;display:inline-block">${esc(c.accao.rotulo)}</a></p>`
    : '';
  const html = `<!doctype html><html lang="${idiomaEmUso}"><body style="margin:0;background:#f3f3f3;font-family:Arial,Helvetica,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden">
<tr><td style="background:#000;padding:20px 28px;color:#fff;font-size:28px;font-weight:700">Billet<span style="font-size:12px;vertical-align:top">®</span></td></tr>
<tr><td style="padding:28px"><h1 style="margin:0 0 20px;font-size:22px;color:#000">${esc(c.titulo)}</h1>${paragrafos}${c.extraHtml ?? ''}${botao}</td></tr>
<tr><td style="background:#000;color:#bbb;padding:16px 28px;font-size:12px">Billet · ${esc(EMPRESA.morada)} · ${esc(EMPRESA.email)}</td></tr>
</table></td></tr></table></body></html>`;
  const texto = [c.titulo, ...c.linhas, c.extraTexto, c.accao && `${c.accao.rotulo}: ${c.accao.url}`, `Billet · ${EMPRESA.email}`]
    .filter(Boolean).join('\n\n');
  return { html, texto };
}

const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0];

export interface IngressoEmail {
  titulo: string; tipo: string; codigo: string; ligacaoAcesso?: string | null; local: string; periodo: string; horario: string;
  /** PNG do QR em base64 (sem prefixo data:). */
  qrBase64: string;
}

export const modelos = {
  verificarEmail(d: { nome: string; url: string }): Mensagem {
    const { html, texto } = moldura({
      titulo: 'Confirme o seu email',
      linhas: [`Olá, ${primeiroNome(d.nome)}. Obrigado por criar conta na Billet!`, 'Confirme o seu email para poder comprar ingressos e criar eventos. A ligação é válida durante 24 horas.', 'Se não criou esta conta, ignore este email.'],
      accao: { rotulo: 'Confirmar o meu email', url: d.url },
    });
    return { assunto: tr('Confirme o seu email na Billet'), html, texto };
  },

  boasVindas(nome: string): Mensagem {
    const { html, texto } = moldura({
      titulo: `Bem-vindo(a) à Billet, ${primeiroNome(nome)}!`,
      linhas: ['O seu email foi confirmado.', 'Já pode comprar ingressos, guardar os seus eventos favoritos e vender os seus próprios eventos.'],
      accao: { rotulo: 'Explorar eventos', url: ligacao('/categorias') },
    });
    return { assunto: tr('Bem-vindo(a) à Billet'), html, texto };
  },

  confirmacaoCompra(d: { nome: string; total: number; ingressos: IngressoEmail[]; porta?: boolean }): Mensagem {
    const blocos = d.ingressos.map((i) => `
<table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 14px;background:#fdca00;border-radius:14px"><tr>
<td style="padding:14px 16px;font-size:14px;color:#000"><strong style="font-size:16px">${esc(i.titulo)}</strong><br>${esc(tr(i.local))} · ${esc(i.periodo)}<br>${esc(tr(i.horario))} · ${esc(tr(`Ingresso ${i.tipo}`))}<br>
${i.ligacaoAcesso ? `<a href="${esc(i.ligacaoAcesso)}">${esc(tr('Assistir online'))}</a><br>` : ''}<span style="display:inline-block;margin-top:6px;background:#fff;border-radius:6px;padding:2px 8px;font-family:monospace">${esc(i.codigo)}</span></td>
<td width="120" align="right" style="padding:10px"><img src="cid:qr-${esc(i.codigo)}" width="100" height="100" alt="QR ${esc(i.codigo)}" style="background:#fff;border-radius:8px;display:block"></td></tr></table>`).join('');
    const { html, texto } = moldura({
      titulo: 'Pagamento confirmado',
      linhas: [d.porta ? 'Olá.' : `Olá, ${primeiroNome(d.nome)}.`, `Recebemos o seu pagamento de ${formatarKz(d.total)}. Aqui estão os seus ingressos; apresente o código QR à entrada.`],
      extraHtml: blocos,
      extraTexto: d.ingressos.map((i) => `• ${i.titulo} — ${i.tipo} — ${tr(i.local)}, ${i.periodo}, ${tr(i.horario)}\n  ${tr('Código')}: ${i.codigo}\n  ${tr('Bilhete')}: ${ligacao(`/bilhete/${i.codigo}`)}${i.ligacaoAcesso ? `\n  ${tr('Assistir online')}: ${i.ligacaoAcesso}` : ''}`).join('\n'),
      accao: d.porta
        ? { rotulo: 'Abrir o bilhete', url: ligacao(`/bilhete/${d.ingressos[0]?.codigo}`) }
        : { rotulo: 'Ver os meus ingressos', url: ligacao('/meus-ingressos') },
    });
    return {
      assunto: tr(`Os seus ingressos — ${d.ingressos[0]?.titulo ?? 'Billet'}`), html, texto,
      anexos: d.ingressos.map((i) => ({ nome: `${i.codigo}.png`, cid: `qr-${i.codigo}`, tipo: 'image/png', base64: i.qrBase64 })),
    };
  },

  ofertaIngressos(d: { nome?: string; evento: string; organizador: string; tipo: string; quantidade: number; temConta: boolean }): Mensagem {
    const { html, texto } = moldura({
      titulo: 'Ofereceram-lhe ingressos',
      linhas: [
        d.nome ? `Olá, ${primeiroNome(d.nome)}.` : 'Olá.',
        `${d.organizador} ofereceu-lhe ${d.quantidade} ingresso(s) ${d.tipo} para «${d.evento}».`,
        d.temConta ? 'Os ingressos já estão na sua conta Billet.' : 'Crie uma conta Billet (ou confirme o email da sua conta) e os ingressos aparecerão automaticamente.',
      ],
      accao: d.temConta ? { rotulo: 'Ver os meus ingressos', url: ligacao('/meus-ingressos') } : { rotulo: 'Criar conta', url: ligacao('/registar') },
    });
    return { assunto: tr(`Ofereceram-lhe ingressos para ${d.evento}`), html, texto };
  },

  eventoSubmetido(d: { nome: string; evento: string }): Mensagem {
    const { html, texto } = moldura({
      titulo: 'Evento recebido',
      linhas: [`Olá, ${primeiroNome(d.nome)}.`, `Recebemos o evento «${d.evento}». A nossa equipa vai analisá-lo e responderá em breve; só depois de aprovado ficará visível e à venda.`],
      accao: { rotulo: 'Ver os meus eventos', url: ligacao('/vender/gerir') },
    });
    return { assunto: tr(`Recebemos o seu evento «${d.evento}»`), html, texto };
  },

  eventoDecidido(d: { nome: string; evento: string; slug: string; aprovado: boolean; motivo?: string }): Mensagem {
    const { html, texto } = moldura(d.aprovado
      ? {
          titulo: 'O seu evento foi aprovado',
          linhas: [`Olá, ${primeiroNome(d.nome)}.`, `O evento «${d.evento}» já está publicado e os ingressos estão à venda.`],
          accao: { rotulo: 'Ver o evento', url: ligacao(`/evento/${d.slug}`) },
        }
      : {
          titulo: 'O seu evento não foi aprovado',
          linhas: [`Olá, ${primeiroNome(d.nome)}.`, `Não foi possível publicar o evento «${d.evento}».`, `Motivo: ${d.motivo ?? 'não indicado'}.`, 'Pode criar um novo evento com os ajustes necessários.'],
          accao: { rotulo: 'Criar evento', url: ligacao('/vender/criar') },
        });
    return { assunto: tr(d.aprovado ? `Evento aprovado: ${d.evento}` : `Evento não aprovado: ${d.evento}`), html, texto };
  },

  redefinirPalavraPasse(d: { nome: string; url: string }): Mensagem {
    const { html, texto } = moldura({
      titulo: 'Redefinir a palavra-passe',
      linhas: [`Olá, ${primeiroNome(d.nome)}.`, 'Recebemos um pedido para redefinir a palavra-passe da sua conta. A ligação é válida durante 1 hora e só pode ser usada uma vez.', 'Se não fez este pedido, ignore este email: a sua palavra-passe continua a mesma.'],
      accao: { rotulo: 'Escolher nova palavra-passe', url: d.url },
    });
    return { assunto: tr('Redefinir a palavra-passe da Billet'), html, texto };
  },

  reembolsoPendente(d: { nome: string; total: number }): Mensagem {
    const { html, texto } = moldura({
      titulo: 'O seu pagamento vai ser reembolsado',
      linhas: [`Olá, ${primeiroNome(d.nome)}.`, `Recebemos o seu pagamento de ${formatarKz(d.total)}, mas os lugares esgotaram-se antes de a confirmação chegar. Lamentamos o incómodo.`, 'A nossa equipa vai reembolsar o valor integralmente e avisá-lo-á quando estiver concluído.'],
    });
    return { assunto: tr('Reembolso do seu pagamento'), html, texto };
  },

  devolucao(d: { nome: string; total: number }): Mensagem {
    const { html, texto } = moldura({
      titulo: 'O seu pagamento vai ser reembolsado',
      linhas: [`Olá, ${primeiroNome(d.nome)}.`, `Recebemos um pagamento de ${formatarKz(d.total)} que não corresponde a nenhuma compra em aberto.`, 'A nossa equipa vai reembolsar o valor integralmente e avisá-lo-á quando estiver concluído.'],
    });
    return { assunto: tr('Reembolso do seu pagamento'), html, texto };
  },

  reembolsoConcluido(d: { nome: string; total: number }): Mensagem {
    const { html, texto } = moldura({
      titulo: 'Reembolso concluído',
      linhas: [`Olá, ${primeiroNome(d.nome)}.`, `O reembolso de ${formatarKz(d.total)} foi processado. Conforme o seu banco, o valor pode demorar alguns dias úteis a aparecer.`],
    });
    return { assunto: tr('Reembolso concluído'), html, texto };
  },

  /** Aviso genérico do serviço de publicidade (campanhas, influenciadores, propostas, pagamentos). */
  aviso(d: { nome: string; assunto: string; titulo: string; linhas: string[]; accao?: { rotulo: string; caminho: string } }): Mensagem {
    const { html, texto } = moldura({
      titulo: d.titulo,
      linhas: [`Olá, ${primeiroNome(d.nome)}.`, ...d.linhas],
      accao: d.accao && { rotulo: d.accao.rotulo, url: ligacao(d.accao.caminho) },
    });
    return { assunto: tr(d.assunto), html, texto };
  },
};
