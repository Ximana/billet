export const DOCUMENTOS = ['termos', 'privacidade', 'reembolsos', 'organizadores', 'influenciadores', 'espacos'] as const;
export type Documento = (typeof DOCUMENTOS)[number];

export interface Valores { comissao: number; comissaoCache: number; express: number; referencia: number }
export interface Conteudo {
  documentos: Record<Documento, { titulo: string; seccoes: { titulo: string; paragrafos: string[] }[] }>;
  perguntas: { pergunta: string; resposta: string }[];
}
