/**
 * Envia todos os emails do site para uma caixa de correio, para os rever no Gmail, no Outlook e no telemóvel.
 *   npm run email:teste -- voce@exemplo.com [pt-AO|pt-PT|en]
 * Usa SMTP_* e EMAIL_REMETENTE do .env. Os dados são fictícios; nada é gravado na base de dados.
 */
import nodemailer from 'nodemailer';
import QRCode from 'qrcode';
import { modelos, montarEm, type Mensagem } from '../src/servidor/email/modelos';
import { eIdioma, type Idioma } from '../src/i18n/config';

async function principal() {
  const [para, idiomaPedido = 'pt-AO'] = process.argv.slice(2);
  if (!para?.includes('@') || !eIdioma(idiomaPedido)) throw new Error('Uso: npm run email:teste -- voce@exemplo.com [pt-AO|pt-PT|en]');
  const idioma: Idioma = idiomaPedido;
  const host = process.env.SMTP_HOST;
  if (!host) throw new Error('SMTP_HOST em falta no .env.');

  const transporte = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORTA ?? 587),
    secure: process.env.SMTP_SEGURO === 'true',
    auth: process.env.SMTP_UTILIZADOR ? { user: process.env.SMTP_UTILIZADOR, pass: process.env.SMTP_PALAVRA_PASSE } : undefined,
  });

  const codigo = 'BLT-TESTE00001';
  const qrBase64 = (await QRCode.toDataURL(codigo, { margin: 1, width: 240 })).split(',')[1];
  const nome = 'Teste Billet';
  const url = `${process.env.APP_URL ?? 'http://localhost:3000'}/`;
  const ingresso = { titulo: 'Evento de teste', tipo: 'Normal', codigo, local: 'Luanda', periodo: '30 de Janeiro', horario: '18h00', qrBase64 };

  const lista: (() => Mensagem)[] = [
    () => modelos.verificarEmail({ nome, url }),
    () => modelos.boasVindas(nome),
    () => modelos.confirmacaoCompra({ nome, total: 5000, ingressos: [ingresso] }),
    () => modelos.ofertaIngressos({ nome, evento: 'Evento de teste', organizador: 'Billet', tipo: 'Normal', quantidade: 2, temConta: false }),
    () => modelos.eventoSubmetido({ nome, evento: 'Evento de teste' }),
    () => modelos.eventoDecidido({ nome, evento: 'Evento de teste', slug: 'evento-de-teste', aprovado: true }),
    () => modelos.eventoDecidido({ nome, evento: 'Evento de teste', slug: 'evento-de-teste', aprovado: false, motivo: 'Imagem em falta' }),
    () => modelos.redefinirPalavraPasse({ nome, url }),
    () => modelos.reembolsoPendente({ nome, total: 5000 }),
    () => modelos.devolucao({ nome, total: 5000 }),
    () => modelos.reembolsoConcluido({ nome, total: 5000 }),
    () => modelos.aviso({ nome, assunto: 'Aviso de teste', titulo: 'Aviso de teste', linhas: ['Esta é uma mensagem de teste.'] }),
  ];

  let falhas = 0;
  for (const criar of lista) {
    const m = montarEm(idioma, criar);
    try {
      await transporte.sendMail({
        from: process.env.EMAIL_REMETENTE ?? 'Billet <nao-responder@billetangola.ao>',
        to: para, subject: `[TESTE] ${m.assunto}`, html: m.html, text: m.texto,
        attachments: (m.anexos ?? []).map((a) => ({ filename: a.nome, cid: a.cid, contentType: a.tipo, content: Buffer.from(a.base64, 'base64') })),
      });
      console.log(`enviado   ${m.assunto}`);
    } catch (e) {
      falhas++;
      console.error(`FALHOU    ${m.assunto}: ${e instanceof Error ? e.message : e}`);
    }
  }
  console.log(`${lista.length - falhas} de ${lista.length} enviados para ${para}.`);
  if (falhas) process.exitCode = 1;
}

principal().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
