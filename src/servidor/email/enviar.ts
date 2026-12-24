import 'server-only';
import { after } from 'next/server';
import nodemailer, { type Transporter } from 'nodemailer';
import type { Prisma } from '@prisma/client';
import { bd } from '../bd';
import { montarEm, type Anexo, type Mensagem } from './modelos';
import { eIdioma, type Idioma } from '@/i18n/config';
import { idiomaActual } from '@/i18n/servidor';

const MAX_TENTATIVAS = 5;
let transporte: Transporter | null = null;

function obterTransporte(): Transporter {
  if (transporte) return transporte;
  const host = process.env.SMTP_HOST;
  if (!host) throw new Error('SMTP_HOST em falta.');
  transporte = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORTA ?? 587),
    secure: process.env.SMTP_SEGURO === 'true',
    auth: process.env.SMTP_UTILIZADOR ? { user: process.env.SMTP_UTILIZADOR, pass: process.env.SMTP_PALAVRA_PASSE } : undefined,
  });
  return transporte;
}

/** Guarda o email na fila e tenta enviá-lo depois de a resposta ao utilizador ter sido enviada. Nunca lança. */
export async function enviarEmail(para: string, criar: Mensagem | ((idioma: Idioma) => Mensagem)): Promise<void> {
  try {
    let mensagem: Mensagem;
    if (typeof criar === 'function') {
      // Idioma da conta do destinatário; sem conta, o de quem originou o pedido.
      const conta = await bd.utilizador.findUnique({ where: { email: para.toLowerCase() }, select: { idioma: true } });
      mensagem = montarEm(eIdioma(conta?.idioma) ? conta.idioma : await idiomaActual(), criar);
    } else mensagem = criar;
    const registo = await bd.email.create({
      data: {
        para, assunto: mensagem.assunto, html: mensagem.html, texto: mensagem.texto,
        anexos: mensagem.anexos ? (mensagem.anexos as unknown as Prisma.InputJsonValue) : undefined,
      },
    });
    const tarefa = () => processarEmail(registo.id).catch((e) => console.error('[email]', e));
    try {
      after(tarefa);
    } catch {
      void tarefa(); // fora de um pedido (ex.: scripts)
    }
  } catch (e) {
    console.error('[email] não foi possível pôr na fila:', e);
  }
}

/** Envia um email da fila. O "claim" atómico impede envios duplicados quando a tarefa agendada e o pedido se cruzam. */
export async function processarEmail(id: string): Promise<boolean> {
  const claim = await bd.email.updateMany({
    where: { id, estado: { in: ['PENDENTE', 'FALHADO'] }, tentativas: { lt: MAX_TENTATIVAS } },
    data: { estado: 'A_ENVIAR', tentativas: { increment: 1 } },
  });
  if (claim.count === 0) return false;

  const e = await bd.email.findUniqueOrThrow({ where: { id } });
  try {
    const anexos = (e.anexos as unknown as Anexo[] | null) ?? [];
    await obterTransporte().sendMail({
      from: process.env.EMAIL_REMETENTE ?? 'Billet <nao-responder@billetangola.ao>',
      to: e.para, subject: e.assunto, html: e.html, text: e.texto,
      attachments: anexos.map((a) => ({ filename: a.nome, cid: a.cid, contentType: a.tipo, content: Buffer.from(a.base64, 'base64') })),
    });
    await bd.email.update({ where: { id }, data: { estado: 'ENVIADO', enviadoEm: new Date(), erro: null } });
    return true;
  } catch (erro) {
    await bd.email.update({ where: { id }, data: { estado: 'FALHADO', erro: String(erro).slice(0, 500) } });
    return false;
  }
}

/** Tarefa agendada: recupera envios interrompidos e repete os falhados (até 5 tentativas). */
export async function processarFila(limite = 50): Promise<{ enviados: number; falhados: number }> {
  await bd.email.updateMany({ where: { estado: 'A_ENVIAR', actualizadoEm: { lt: new Date(Date.now() - 10 * 60_000) } }, data: { estado: 'PENDENTE' } });
  const pendentes = await bd.email.findMany({
    where: { estado: { in: ['PENDENTE', 'FALHADO'] }, tentativas: { lt: MAX_TENTATIVAS } },
    orderBy: { criadoEm: 'asc' }, take: limite, select: { id: true },
  });
  let enviados = 0;
  for (const { id } of pendentes) if (await processarEmail(id)) enviados++;
  return { enviados, falhados: pendentes.length - enviados };
}

/** Reenvio manual pela administração: volta a pôr o email em fila com as tentativas a zero. */
export async function reenviarEmail(id: string): Promise<boolean> {
  await bd.email.update({ where: { id }, data: { estado: 'PENDENTE', tentativas: 0, erro: null } });
  return processarEmail(id);
}
