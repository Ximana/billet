import { z } from 'zod';
import { EMPRESA } from '@/config/empresa';
import { enviarEmail, modelos } from '@/servidor/email';
import { ip, json, lerJson, manipulador } from '@/servidor/http';
import { limitar } from '@/servidor/limitador';

const esquema = z.object({
  nome: z.string().trim().min(3, 'Indique o seu nome completo.').max(120),
  email: z.string().trim().email('Email inválido.').max(160),
  assunto: z.string().trim().min(3, 'Indique o assunto.').max(120),
  mensagem: z.string().trim().min(10, 'Escreva a sua mensagem (pelo menos 10 caracteres).').max(3000),
});

export const POST = manipulador(async (req) => {
  await limitar(`contacto:${ip(req)}`, 5, 60 * 60_000);
  const d = esquema.parse(await lerJson(req));
  // Limite global: protege a quota de envio de emails.
  await limitar('contacto:todos', 60, 60 * 60_000);
  await enviarEmail(EMPRESA.email, () => modelos.aviso({
    nome: 'equipa', assunto: `Contacto: ${d.assunto}`, titulo: 'Nova mensagem do site',
    linhas: [`De: ${d.nome} <${d.email}>`, d.mensagem],
  }));
  return json({ ok: true });
});
