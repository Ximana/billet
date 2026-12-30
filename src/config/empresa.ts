/**
 * Dados da empresa mostrados no site e nos emails. Defina-os nas variáveis de ambiente
 * (na Vercel é preciso voltar a publicar depois de as mudar). O que estiver vazio não é mostrado.
 */
export const EMPRESA = {
  email: process.env.NEXT_PUBLIC_CONTACTO_EMAIL || 'info@billetangola.ao',
  telefone: process.env.NEXT_PUBLIC_CONTACTO_TELEFONE || '',
  morada: process.env.NEXT_PUBLIC_CONTACTO_MORADA || 'Rua projectada, Morro Bento, Luanda',
  nomeLegal: process.env.NEXT_PUBLIC_EMPRESA_NOME || '',
  nif: process.env.NEXT_PUBLIC_EMPRESA_NIF || '',
};

/** Mude a versão sempre que o texto dos termos mudar: fica gravada em cada aceitação. */
export const VERSAO_TERMOS = '2026-12-27';

/** Enquanto um jurista não rever os textos, as páginas legais avisam que são provisórios. */
export const TERMOS_REVISTOS = process.env.NEXT_PUBLIC_TERMOS_REVISTOS === 'true';
