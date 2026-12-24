import type { Idioma } from '../config';
import { aplicacao } from './aplicacao';
import { base } from './base';

export interface Fragmento { en: Record<string, string>; ptPT: Record<string, string> }

const partes: Fragmento[] = [base, aplicacao];

export const dicionarios: Record<Idioma, Record<string, string>> = {
  'pt-AO': {},
  'pt-PT': Object.assign({}, ...partes.map((p) => p.ptPT)),
  en: Object.assign({}, ...partes.map((p) => p.en)),
};
