import { z } from 'zod';

const email = z.string().trim().toLowerCase().email('Email inválido.');
const telemovel = z.string().transform((s) => s.replace(/\s/g, '')).refine((v) => /^9\d{8}$/.test(v), 'Contacto inválido (9 dígitos, começa por 9).');
const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida.');
const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Hora inválida.');

export const esquemaRegisto = z.object({
  nome: z.string().trim().min(3, 'Indique o seu nome completo.').max(120),
  email,
  contacto: telemovel,
  palavraPasse: z.string().min(8, 'A palavra-passe deve ter pelo menos 8 caracteres.').max(72, 'A palavra-passe é demasiado longa.'),
});

export const esquemaEntrada = z.object({ email, palavraPasse: z.string().min(1, 'Indique a palavra-passe.').max(72) });

export const esquemaPedido = z.object({
  itens: z.array(z.object({
    eventoId: z.string().min(1),
    tipoId: z.string().min(1),
    quantidade: z.number().int().min(1).max(50, 'Quantidade demasiado grande.'),
  })).min(1, 'O pedido não tem ingressos.').max(20),
});

export const esquemaPagamento = z.discriminatedUnion('metodo', [
  z.object({ metodo: z.literal('MULTICAIXA_EXPRESS'), pedidoId: z.string().min(1), telemovel }),
  z.object({ metodo: z.literal('REFERENCIA'), pedidoId: z.string().min(1) }),
]);

export const esquemaVendas = z.object({ encerradas: z.boolean() });

export const esquemaOferta = z.object({
  tipoId: z.string().min(1),
  quantidade: z.coerce.number().int().min(1, 'Indique a quantidade.').max(200),
  email,
});

export const esquemaValidacao = z.object({ codigo: z.string().trim().toUpperCase().regex(/^BLT-[A-Z0-9]{10}$/, 'Código inválido.') });

export const esquemaWebhook = z.object({
  referenciaExterna: z.string().min(1),
  estado: z.enum(['CONFIRMADO', 'FALHADO']),
});

const hoje = () => new Date().toISOString().slice(0, 10);

const esquemaSessao = z.object({
  data,
  horaInicio: hora,
  horaFim: hora,
  local: z.string().trim().min(2, 'Indique o local da sessão.').max(160),
}).refine((s) => s.horaFim > s.horaInicio, { message: 'A hora de fim tem de ser depois da de início.', path: ['horaFim'] });

const esquemaTipoIngresso = z.object({
  nome: z.string().trim().min(1, 'Indique o nome do ingresso.').max(40),
  descricao: z.string().trim().max(160).optional().transform((v) => v || undefined),
  lugares: z.coerce.number().int().min(1).max(100000),
  preco: z.coerce.number().int().min(0).max(10_000_000),
  limiteCompra: z.coerce.number().int().min(1).max(50).default(10),
});

export const esquemaEvento = z.object({
  organizador: z.string().trim().min(2, 'Indique o organizador.').max(120),
  nome: z.string().trim().min(3, 'Indique o nome do evento.').max(160),
  sessoes: z.array(esquemaSessao).min(1, 'Indique pelo menos uma sessão.').max(30, 'No máximo 30 sessões.'),
  categoria: z.string().min(1, 'Escolha uma categoria.'),
  formato: z.enum(['Presencial', 'Online', 'Híbrido'], { errorMap: () => ({ message: 'Escolha o formato.' }) }),
  palavrasChave: z.string().max(300).default(''),
  contacto: telemovel,
  email,
  iban: z.string().transform((s) => s.replace(/\s/g, '').toUpperCase()).refine((v) => /^AO06\d{21}$/.test(v), 'IBAN inválido (AO06 seguido de 21 dígitos).'),
  descricao: z.string().trim().min(10, 'Descreva o evento.').max(5000),
  ingressos: z.array(esquemaTipoIngresso).min(1, 'Indique pelo menos um tipo de ingresso.').max(20, 'No máximo 20 tipos de ingresso.'),
})
  .refine((d) => d.sessoes.every((s) => s.data >= hoje()), { message: 'Há sessões com data que já passou.', path: ['sessoes'] })
  .refine((d) => new Set(d.sessoes.map((s) => `${s.data}|${s.horaInicio}|${s.local.toLowerCase()}`)).size === d.sessoes.length, { message: 'Há sessões repetidas (mesmo dia, hora e local).', path: ['sessoes'] })
  .refine((d) => new Set(d.ingressos.map((i) => i.nome.toLowerCase())).size === d.ingressos.length, { message: 'Os tipos de ingresso devem ter nomes diferentes.', path: ['ingressos'] });

export type DadosEvento = z.infer<typeof esquemaEvento>;

// ---------- recuperação de palavra-passe e administração ----------
export const esquemaRecuperacao = z.object({ email });

export const esquemaRedefinicao = z.object({
  token: z.string().min(20, 'Ligação inválida.').max(100),
  palavraPasse: z.string().min(8, 'A palavra-passe deve ter pelo menos 8 caracteres.').max(72, 'A palavra-passe é demasiado longa.'),
});

export const esquemaDecisao = z.object({
  decisao: z.enum(['PUBLICADO', 'RECUSADO', 'ARQUIVADO']),
  motivo: z.string().trim().max(500).optional(),
}).refine((d) => d.decisao !== 'RECUSADO' || !!d.motivo, { message: 'Indique o motivo da recusa.', path: ['motivo'] });

export const esquemaPapel = z.object({ papel: z.enum(['UTILIZADOR', 'ADMIN']) });

export const esquemaVerificacao = z.object({ token: z.string().min(20, 'Ligação inválida.').max(100) });
