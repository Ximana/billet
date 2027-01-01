import { z } from 'zod';
import { COMODIDADES, MAX_IMAGENS_ESPACO, PRECO_MAXIMO_ESPACO, PRECO_MINIMO_ESPACO, PROVINCIAS, TIPOS_ESPACO } from '@/utilitarios/espacos';
import { CACHE_MAXIMO, CACHE_MINIMO, MAX_INFLUENCIADORES_POR_CAMPANHA } from '@/utilitarios/publicidade';

const email = z.string().trim().toLowerCase().email('Email inválido.');
const telemovel = z.string().transform((s) => s.replace(/\s/g, '')).refine((v) => /^9\d{8}$/.test(v), 'Contacto inválido (9 dígitos, começa por 9).');
const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida.');
const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Hora inválida.');

const COMUNS = new Set(['password', 'password1', 'password123', 'palavrapasse', 'qwerty123', 'qwertyuiop', 'abc12345', 'iloveyou', 'angola123', 'luanda123', 'billet123', 'billet2027', '1q2w3e4r', 'passw0rd']);
const palavraPasseNova = z.string().min(8, 'A palavra-passe deve ter pelo menos 8 caracteres.').max(72, 'A palavra-passe é demasiado longa.')
  .refine((v) => !/^\d+$/.test(v) && !/^(.)\1+$/.test(v) && !COMUNS.has(v.toLowerCase()), 'Essa palavra-passe é demasiado fácil de adivinhar. Misture letras e números.');

const aceitaTermos = z.literal(true, { error: 'Tem de aceitar os termos para continuar.' });

export const esquemaRegisto = z.object({
  aceitaTermos,
  nome: z.string().trim().min(3, 'Indique o seu nome completo.').max(120),
  email,
  contacto: telemovel,
  palavraPasse: palavraPasseNova,
});

export const esquemaEntrada = z.object({
  email,
  palavraPasse: z.string().min(1, 'Indique a palavra-passe.').max(72),
  codigo: z.string().trim().regex(/^\d{6}$/, 'Código inválido ou expirado. Peça um novo.').optional(),
});

export const esquemaPedido = z.object({
  aceitaTermos,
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

export const esquemaValidacao = z.object({
  codigo: z.string().trim().toUpperCase().max(300, 'Código inválido.').regex(/BLT-[A-Z0-9]{10}/, 'Código inválido.'),
  eventoId: z.string().min(1).optional(),
  forcar: z.boolean().optional(),
});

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
  categoria: z.string().min(1, 'Escolha a categoria da sessão.'),
  formato: z.enum(['Presencial', 'Online', 'Híbrido'], { error: 'Escolha o formato da sessão.' }),
}).refine((s) => s.horaFim > s.horaInicio, { message: 'A hora de fim tem de ser depois da de início.', path: ['horaFim'] });

const esquemaTipoIngresso = z.object({
  nome: z.string().trim().min(1, 'Indique o nome do ingresso.').max(40),
  descricao: z.string().trim().max(160).optional().transform((v) => v || undefined),
  lugares: z.coerce.number().int().min(1).max(100000),
  preco: z.coerce.number().int().min(0).max(10_000_000),
  limiteCompra: z.coerce.number().int().min(1).max(50).default(10),
});

const iban = z.string().transform((s) => s.replace(/\s/g, '').toUpperCase()).refine((v) => /^AO06\d{21}$/.test(v), 'IBAN inválido (AO06 seguido de 21 dígitos).');
export const esquemaIban = z.object({ iban });
export const esquemaSuspensao = z.object({ suspender: z.boolean(), motivo: z.string().trim().max(500).optional() });
export const esquemaCancelarCache = z.object({ motivo: z.string().trim().min(3, 'Indique o motivo.').max(500) });

const camposEvento = {
  organizador: z.string().trim().min(2, 'Indique o organizador.').max(120),
  nome: z.string().trim().min(3, 'Indique o nome do evento.').max(160),
  sessoes: z.array(esquemaSessao).min(1, 'Indique pelo menos uma sessão.').max(30, 'No máximo 30 sessões.'),
  palavrasChave: z.string().max(300).default(''),
  contacto: telemovel,
  email,
  iban,
  descricao: z.string().trim().min(10, 'Descreva o evento.').max(5000),
  ligacaoAcesso: z.string().trim().max(300).optional().transform((v) => v || undefined)
    .refine((v) => v === undefined || /^https:\/\/[^\s]+\.[^\s]+$/i.test(v), 'Indique uma ligação válida (começa por https://).'),
  /** Vídeos já enviados directamente para o Cloudinary. */
  videos: z.array(z.string().url().max(500)).max(2).default([]),
  ingressos: z.array(esquemaTipoIngresso).min(1, 'Indique pelo menos um tipo de ingresso.').max(20, 'No máximo 20 tipos de ingresso.'),
};

export const esquemaEvento = z.object(camposEvento)
  .refine((d) => d.sessoes.every((s) => s.data >= hoje()), { message: 'Há sessões com data que já passou.', path: ['sessoes'] })
  .refine((d) => new Set(d.sessoes.map((s) => `${s.data}|${s.horaInicio}|${s.local.toLowerCase()}`)).size === d.sessoes.length, { message: 'Há sessões repetidas (mesmo dia, hora e local).', path: ['sessoes'] })
  .refine((d) => new Set(d.ingressos.map((i) => i.nome.toLowerCase())).size === d.ingressos.length, { message: 'Os tipos de ingresso devem ter nomes diferentes.', path: ['ingressos'] });


/** Edição: os tipos existentes trazem `id`; as datas passadas já existentes são aceites (verificado no serviço). */
export const esquemaEdicao = z.object({ ...camposEvento, ingressos: z.array(esquemaTipoIngresso.extend({ id: z.string().max(40).optional() })).min(1, 'Indique pelo menos um tipo de ingresso.').max(20, 'No máximo 20 tipos de ingresso.') })
  .refine((d) => new Set(d.sessoes.map((s) => `${s.data}|${s.horaInicio}|${s.local.toLowerCase()}`)).size === d.sessoes.length, { message: 'Há sessões repetidas (mesmo dia, hora e local).', path: ['sessoes'] })
  .refine((d) => new Set(d.ingressos.map((i) => i.nome.toLowerCase())).size === d.ingressos.length, { message: 'Os tipos de ingresso devem ter nomes diferentes.', path: ['ingressos'] });
export type DadosEdicao = z.infer<typeof esquemaEdicao>;
export type DadosEvento = z.infer<typeof esquemaEvento>;

// ---------- recuperação de palavra-passe e administração ----------
export const esquemaRecuperacao = z.object({ email });

export const esquemaRedefinicao = z.object({
  token: z.string().min(20, 'Ligação inválida.').max(100),
  palavraPasse: palavraPasseNova,
});

export const esquemaDecisao = z.object({
  decisao: z.enum(['PUBLICADO', 'RECUSADO', 'ARQUIVADO']),
  motivo: z.string().trim().max(500).optional(),
}).refine((d) => d.decisao !== 'RECUSADO' || !!d.motivo, { message: 'Indique o motivo da recusa.', path: ['motivo'] });

export const esquemaPapel = z.object({ papel: z.enum(['UTILIZADOR', 'ADMIN']) });

export const esquemaVerificacao = z.object({ token: z.string().min(20, 'Ligação inválida.').max(100) });

// ---------- Publicidade ----------
const dinheiro = (min: number, max: number) => z.number({ error: 'Indique um valor.' }).int('Indique um valor inteiro.').min(min, `O valor mínimo é ${min.toLocaleString('pt-AO')} Kz.`).max(max, 'Valor demasiado alto.');
const textoOpcional = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);

export const esquemaPorta = z.object({
  tipoId: z.string().min(1, 'Escolha o tipo de ingresso.'),
  quantidade: z.number({ error: 'Indique a quantidade.' }).int().min(1, 'Mínimo 1 ingresso.').max(50, 'Máximo 50 ingressos por venda.'),
  email: z.string().trim().toLowerCase().email('Email inválido.').optional().or(z.literal('').transform(() => undefined)),
  contacto: telemovel.optional().or(z.literal('').transform(() => undefined)),
});
export const esquemaAccaoPorta = z.object({ accao: z.literal('ENTRAR') });

export const esquemaCampanha = z.object({
  organizador: z.string().trim().min(2, 'Indique o organizador.').max(120),
  nome: z.string().trim().min(3, 'Indique o nome do evento.').max(120),
  descricao: z.string().trim().min(10, 'Descreva o evento.').max(3000),
  local: z.string().trim().min(2, 'Indique o local.').max(160),
  categoria: z.string().min(1, 'Escolha uma categoria.'),
  formato: z.enum(['Presencial', 'Online', 'Híbrido'], { error: 'Escolha o formato.' }),
  dataInicio: data,
  dataFim: data,
  horario: z.string().trim().min(2, 'Indique o horário.').max(60),
  ligacao: z.string().trim().max(300).optional().transform((v) => v || undefined)
    .refine((v) => v === undefined || /^https?:\/\/[^\s]+\.[^\s]+$/i.test(v), 'Indique uma ligação válida (começa por https://).'),
  contacto: telemovel,
  email,
  pacote: z.enum(['SITE', 'SITE_REDES', 'PREMIUM'], { error: 'Escolha um pacote.' }),
  /** Influenciadores escolhidos, cada um com a oferta inicial (se omitida, usa o cachê de referência dele). */
  influenciadores: z.array(z.object({ id: z.string().min(1), cache: dinheiro(CACHE_MINIMO, CACHE_MAXIMO).optional() })).max(MAX_INFLUENCIADORES_POR_CAMPANHA, `Pode escolher no máximo ${MAX_INFLUENCIADORES_POR_CAMPANHA} influenciadores.`).default([]),
}).refine((d) => d.dataFim >= d.dataInicio, { message: 'A data de fim não pode ser anterior à de início.', path: ['dataFim'] });
export type DadosCampanha = z.infer<typeof esquemaCampanha>;

export const esquemaNovasPropostas = z.object({
  influenciadores: z.array(z.object({ id: z.string().min(1), cache: dinheiro(CACHE_MINIMO, CACHE_MAXIMO).optional() })).min(1, 'Escolha pelo menos um influenciador.').max(MAX_INFLUENCIADORES_POR_CAMPANHA),
});

export const esquemaInfluenciador = z.object({
  nomeArtistico: z.string().trim().min(2, 'Indique o seu nome artístico.').max(80),
  nicho: z.string().trim().min(2, 'Indique o seu nicho (ex.: música, humor, moda).').max(60),
  cidade: z.string().trim().min(2, 'Indique a cidade.').max(60),
  descricao: z.string().trim().min(20, 'Escreva uma apresentação (pelo menos 20 caracteres).').max(800),
  seguidores: z.number({ error: 'Indique o número de seguidores.' }).int().min(100, 'Indique o número total de seguidores (mínimo 100).').max(500_000_000),
  instagram: textoOpcional(120), tiktok: textoOpcional(120), youtube: textoOpcional(120), facebook: textoOpcional(120),
  cacheBase: dinheiro(CACHE_MINIMO, CACHE_MAXIMO),
}).refine((d) => !!(d.instagram || d.tiktok || d.youtube || d.facebook), { message: 'Indique pelo menos uma rede social.', path: ['instagram'] });
export type DadosInfluenciador = z.infer<typeof esquemaInfluenciador>;

export const esquemaAccaoProposta = z.discriminatedUnion('accao', [
  z.object({ accao: z.literal('ACEITAR') }),
  z.object({ accao: z.literal('RECUSAR'), texto: textoOpcional(500) }),
  z.object({ accao: z.literal('CANCELAR') }),
  z.object({ accao: z.literal('PUBLICAR'), ligacao: z.string().trim().max(300).regex(/^https:\/\/[^\s]+\.[^\s]+$/i, 'Indique uma ligação válida (começa por https://).') }),
  z.object({ accao: z.literal('CONTRAPROPOR'), valor: dinheiro(CACHE_MINIMO, CACHE_MAXIMO), texto: textoOpcional(500) }),
  z.object({ accao: z.literal('MENSAGEM'), texto: z.string().trim().min(1, 'Escreva uma mensagem.').max(500) }),
]);

export const esquemaPagamentoPublicidade = z.discriminatedUnion('metodo', [
  z.object({ metodo: z.literal('MULTICAIXA_EXPRESS'), telemovel }),
  z.object({ metodo: z.literal('REFERENCIA') }),
]).and(z.object({ alvo: z.enum(['CAMPANHA', 'PROPOSTA']), id: z.string().min(1) }));

export const esquemaDecisaoCampanha = z.object({
  decisao: z.enum(['ACTIVA', 'RECUSADA']),
  motivo: z.string().trim().max(500).optional(),
}).refine((d) => d.decisao !== 'RECUSADA' || !!d.motivo, { message: 'Indique o motivo da recusa.', path: ['motivo'] });

export const esquemaDecisaoInfluenciador = z.object({
  decisao: z.enum(['APROVADO', 'RECUSADO', 'SUSPENSO']),
  motivo: z.string().trim().max(500).optional(),
}).refine((d) => d.decisao === 'APROVADO' || !!d.motivo, { message: 'Indique o motivo.', path: ['motivo'] });

export const esquemaEspaco = z.object({
  nome: z.string().trim().min(3, 'Indique o nome do espaço.').max(120),
  tipo: z.enum(TIPOS_ESPACO, { error: 'Escolha o tipo de espaço.' }),
  descricao: z.string().trim().min(20, 'Descreva o espaço (pelo menos 20 caracteres).').max(3000),
  provincia: z.enum(PROVINCIAS, { error: 'Escolha a província.' }),
  cidade: z.string().trim().min(2, 'Indique a cidade ou município.').max(80),
  endereco: z.string().trim().min(3, 'Indique a morada.').max(200),
  capacidade: z.number({ error: 'Indique a capacidade.' }).int().min(1, 'Indique a capacidade.').max(1_000_000, 'Capacidade demasiado grande.'),
  preco: z.number({ error: 'Preço inválido.' }).int().min(PRECO_MINIMO_ESPACO, 'Preço demasiado baixo.').max(PRECO_MAXIMO_ESPACO, 'Preço demasiado alto.').nullish().transform((v) => v ?? undefined),
  comodidades: z.array(z.enum(COMODIDADES)).max(COMODIDADES.length).default([]),
  contacto: telemovel,
  email,
  /** Só na edição: imagens já guardadas que se mantêm (as outras são removidas). */
  imagensManter: z.array(z.string().max(500)).max(MAX_IMAGENS_ESPACO).optional(),
});
export type DadosEspaco = z.infer<typeof esquemaEspaco>;

export const esquemaPedidoEspaco = z.object({
  data: z.string().trim().max(60).optional(),
  pessoas: z.number().int().min(1).max(1_000_000).optional(),
  mensagem: z.string().trim().min(5, 'Escreva uma mensagem.').max(1000),
});

export const esquemaDecisaoEspaco = z.object({
  decisao: z.enum(['PUBLICADO', 'RECUSADO']),
  motivo: z.string().trim().max(500).optional(),
}).refine((d) => d.decisao !== 'RECUSADO' || !!d.motivo, { message: 'Indique o motivo da recusa.', path: ['motivo'] });

export const esquemaEstadoEspaco = z.object({ accao: z.enum(['ARQUIVAR', 'REACTIVAR']) });

// ---------- conta e administração ----------
const motivo = z.string().trim().min(3, 'Indique o motivo.').max(500);

export const esquemaConta = z.discriminatedUnion('accao', [
  z.object({ accao: z.literal('PERFIL'), nome: z.string().trim().min(2, 'Indique o seu nome.').max(120), contacto: telemovel, idioma: z.enum(['pt-AO', 'pt-PT', 'en']) }),
  z.object({ accao: z.literal('PALAVRA_PASSE'), actual: z.string().min(1).max(72), nova: palavraPasseNova }),
  z.object({ accao: z.literal('EMAIL'), email, actual: z.string().min(1).max(72) }),
  z.object({ accao: z.literal('ELIMINAR'), actual: z.string().min(1).max(72) }),
]);
export const esquemaCancelamento = z.object({ motivo });
export const esquemaIngressoAccao = z.discriminatedUnion('accao', [
  z.object({ accao: z.literal('TRANSFERIR'), email }),
  z.object({ accao: z.literal('REEMBOLSO') }),
]);
export const esquemaAnulacao = z.object({ codigo: z.string().trim().min(4).max(300), motivo, reembolsar: z.boolean() });
export const esquemaDestaque = z.object({ destaque: z.boolean() });
export const esquemaAlteracao = z.object({ aprovar: z.boolean(), motivo: z.string().trim().max(500).optional() });
export const esquemaCategoria = z.discriminatedUnion('accao', [
  z.object({ accao: z.literal('GUARDAR'), id: z.string().optional(), nome: z.string().trim().min(2, 'Indique o nome da categoria.').max(40), gradiente: z.string().regex(/^linear-gradient\([#0-9a-zA-Z,%. ()-]{5,120}\)$/, 'Cor inválida.') }),
  z.object({ accao: z.literal('MOVER'), id: z.string(), sentido: z.union([z.literal(1), z.literal(-1)]) }),
  z.object({ accao: z.literal('APAGAR'), id: z.string() }),
]);
