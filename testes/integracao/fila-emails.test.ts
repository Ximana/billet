import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bd, limparBd } from '../ajuda/bd';

const { sendMail } = vi.hoisted(() => ({ sendMail: vi.fn() }));
// O transporte SMTP é substituído; o resto da fila (claim, tentativas, recuperação) corre a sério.
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ sendMail }) } }));

import { processarEmail, processarFila, reenviarEmail } from '@/servidor/email';

const novoEmail = (extra: Record<string, unknown> = {}) =>
  bd.email.create({ data: { para: 'ana@teste.ao', assunto: 'Olá', html: '<p>Olá</p>', texto: 'Olá', ...extra } });
const estado = async (id: string) => bd.email.findUniqueOrThrow({ where: { id } });

beforeEach(async () => {
  await limparBd();
  sendMail.mockReset();
  sendMail.mockResolvedValue({});
  process.env.SMTP_HOST = 'smtp.teste';
});

describe('fila de emails', () => {
  it('envia, regista o resultado e converte os anexos inline', async () => {
    const e = await novoEmail({ anexos: [{ nome: 'a.png', cid: 'qr-1', tipo: 'image/png', base64: 'AAAA' }] });
    await expect(processarEmail(e.id)).resolves.toBe(true);

    const chamada = sendMail.mock.calls[0][0];
    expect(chamada).toMatchObject({ to: 'ana@teste.ao', subject: 'Olá', html: '<p>Olá</p>' });
    expect(chamada.attachments[0]).toMatchObject({ cid: 'qr-1', contentType: 'image/png' });
    expect(Buffer.isBuffer(chamada.attachments[0].content)).toBe(true);
    expect(await estado(e.id)).toMatchObject({ estado: 'ENVIADO', tentativas: 1, erro: null });
    expect((await estado(e.id)).enviadoEm).not.toBeNull();
  });

  it('guarda o erro quando o envio falha e tenta de novo mais tarde', async () => {
    const e = await novoEmail();
    sendMail.mockRejectedValueOnce(new Error('ligação recusada'));
    await expect(processarEmail(e.id)).resolves.toBe(false);
    expect(await estado(e.id)).toMatchObject({ estado: 'FALHADO', tentativas: 1 });
    expect((await estado(e.id)).erro).toContain('ligação recusada');

    await expect(processarEmail(e.id)).resolves.toBe(true);
    expect(await estado(e.id)).toMatchObject({ estado: 'ENVIADO', tentativas: 2 });
  });

  it('desiste ao fim de 5 tentativas', async () => {
    const e = await novoEmail({ estado: 'FALHADO', tentativas: 5 });
    await expect(processarEmail(e.id)).resolves.toBe(false);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('execuções em simultâneo enviam o email uma só vez', async () => {
    const e = await novoEmail();
    await Promise.all([processarEmail(e.id), processarEmail(e.id), processarEmail(e.id)]);
    expect(sendMail).toHaveBeenCalledTimes(1);
  });

  it('a tarefa agendada repete falhados e recupera envios interrompidos', async () => {
    const falhado = await novoEmail({ estado: 'FALHADO', tentativas: 1 });
    const preso = await novoEmail({ estado: 'A_ENVIAR' });
    const emCurso = await novoEmail({ estado: 'A_ENVIAR' });
    const enviado = await novoEmail({ estado: 'ENVIADO' });
    await bd.$executeRaw`UPDATE "Email" SET "actualizadoEm" = now() - interval '11 minutes' WHERE "id" = ${preso.id}`;

    const r = await processarFila();
    expect(r).toEqual({ enviados: 2, falhados: 0 });
    expect(sendMail).toHaveBeenCalledTimes(2);
    expect((await estado(falhado.id)).estado).toBe('ENVIADO');
    expect((await estado(preso.id)).estado).toBe('ENVIADO');
    expect((await estado(emCurso.id)).estado).toBe('A_ENVIAR'); // recente: pode estar a ser enviado agora
    expect((await estado(enviado.id)).tentativas).toBe(0);
  });

  it('o reenvio manual repõe as tentativas', async () => {
    const e = await novoEmail({ estado: 'ENVIADO', tentativas: 3 });
    await expect(reenviarEmail(e.id)).resolves.toBe(true);
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(await estado(e.id)).toMatchObject({ estado: 'ENVIADO', tentativas: 1 });
  });
});
