/**
 * Tradução ao estilo «gettext»: a chave é o próprio texto em português de Angola (idioma de origem).
 * - pt-AO mostra a chave tal como está;
 * - pt-PT deriva-se por regras (`./portugal`); só precisa de entradas onde as regras não chegam;
 * - en precisa de uma entrada para cada texto.
 * Os dicionários estão em `./dicionarios`. Sem tradução, mostra-se o português (nunca um erro).
 */
import { type Idioma, paraIdioma } from './config';
import { dicionarios } from './dicionarios';
import { paraPortugal } from './portugal';

export type Variaveis = Record<string, string | number | null | undefined | FormDataEntryValue>;
export type Tradutor = (texto: string, variaveis?: Variaveis) => string;

const preencher = (s: string, v?: Variaveis) => (v ? s.replace(/\{(\w+)\}/g, (m, n: string) => (n in v ? String(v[n]) : m)) : s);
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

interface Padrao { regex: RegExp; nomes: string[]; destino: string }
const cache = new Map<Idioma, Padrao[]>();

/** Chaves com `{nome}` também reconhecem a frase já preenchida (ex.: mensagens de erro montadas no servidor). */
function padroes(idioma: Idioma): Padrao[] {
  let lista = cache.get(idioma);
  if (!lista) {
    lista = Object.entries(dicionarios[idioma])
      .filter(([chave]) => /\{\w+\}/.test(chave) && chave.replace(/\{\w+\}/g, '').trim().length >= 3)
      // Os padrões com mais texto fixo primeiro, para não serem apanhados por um mais genérico.
      .sort(([a], [b]) => b.replace(/\{\w+\}/g, '').length - a.replace(/\{\w+\}/g, '').length)
      .map(([chave, destino]) => {
        const nomes: string[] = [];
        const partes = chave.split(/\{(\w+)\}/g);
        const fonte = partes.map((p, i) => (i % 2 ? (nomes.push(p), '([\\s\\S]+?)') : escapar(p))).join('');
        return { regex: new RegExp(`^${fonte}$`), nomes, destino };
      });
    cache.set(idioma, lista);
  }
  return lista;
}

/** Texto sem variáveis preenchidas nem tradução directa: o português de Portugal deriva-se por regras. */
const adaptar = (idioma: Idioma, texto: string) => (idioma === 'pt-PT' ? paraPortugal(texto) : texto);

/** Texto da interface (chave exacta). Seguro para valores escritos por utilizadores, que ficam como estão. */
export function traduzir(idioma: Idioma, texto: string, variaveis?: Variaveis): string {
  return preencher(dicionarios[idioma][texto] ?? adaptar(idioma, texto), variaveis);
}

/** Frases já montadas (erros do servidor, emails): reconhece também as chaves com `{nome}`. */
export function traduzirFrase(idioma: Idioma, frase: string): string {
  const directa = dicionarios[idioma][frase];
  if (directa !== undefined) return directa;
  if (idioma === 'en') {
    for (const p of padroes(idioma)) {
      const m = p.regex.exec(frase);
      if (m) return preencher(p.destino, Object.fromEntries(p.nomes.map((n, i) => [n, dicionarios[idioma][m[i + 1]] ?? m[i + 1]])));
    }
  }
  return adaptar(idioma, frase);
}

/** Para componentes de servidor: `const t = tradutor((await params).idioma)`. */
export function tradutor(idioma: string | undefined): Tradutor {
  const i = paraIdioma(idioma);
  return (texto, variaveis) => traduzir(i, texto, variaveis);
}
