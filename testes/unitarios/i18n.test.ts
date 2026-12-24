import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { dicionarios } from '@/i18n/dicionarios';
import { traduzir, traduzirFrase } from '@/i18n/traduzir';
import { PROVINCIAS } from '@/utilitarios/espacos';
import { formatarKz, formatarPeriodoCurto, formatarPeriodoExtenso } from '@/utilitarios/formatar';

describe('traduzir', () => {
  it('mostra o original em pt-AO', () => expect(traduzir('pt-AO', 'Os meus ingressos')).toBe('Os meus ingressos'));
  it('adapta a ortografia e o vocabulário em pt-PT', () => {
    expect(traduzir('pt-PT', 'Ingresso activo, seleccionado directamente')).toBe('Bilhete ativo, selecionado diretamente');
  });
  it('preenche variáveis em inglês', () => expect(traduzir('en', 'Restam {disponiveis} lugares', { disponiveis: 3 })).toBe('Only 3 seats left'));
  it('reconhece frases já montadas no servidor', () => {
    expect(traduzirFrase('en', 'Só existem 4 lugares disponíveis neste tipo.')).toBe('Only 4 seats are available for this type.');
  });
  it('não altera valores escritos por utilizadores', () => expect(traduzir('en', 'Espaço Baía')).toBe('Espaço Baía'));
});

describe('formatação por idioma', () => {
  it('dinheiro', () => {
    expect(formatarKz(20000)).toBe('20.000,00 Kz');
    expect(formatarKz(20000, 'en')).toBe('20,000.00 Kz');
  });
  it('datas', () => {
    expect(formatarPeriodoCurto('2027-10-30', undefined, 'en')).toBe('30 Oct');
    expect(formatarPeriodoExtenso('2027-11-08', '2027-11-09')).toBe('08 - 09 de Novembro de 2027');
    expect(formatarPeriodoExtenso('2027-11-08', '2027-11-09', 'pt-PT')).toBe('08 - 09 de novembro de 2027');
  });
});

/** Todos os textos escritos directamente em t('…') têm de ter tradução em inglês. */
it('o dicionário inglês cobre os textos do código', () => {
  const ficheiros = (pasta: string): string[] =>
    readdirSync(pasta, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? ficheiros(join(pasta, f.name)) : /\.tsx?$/.test(f.name) ? [join(pasta, f.name)] : []));
  // Iguais nos dois idiomas.
  const iguais = new Set<string>([...PROVINCIAS, 'Billet', 'PDF']);
  const falta = new Set<string>();
  const literais = (n: ts.Node) => {
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
      if (/[A-Za-zÀ-ú]{2}/.test(n.text) && dicionarios.en[n.text] === undefined && !iguais.has(n.text)) falta.add(n.text);
    } else if (ts.isConditionalExpression(n)) {
      literais(n.whenTrue);
      literais(n.whenFalse);
    }
  };
  for (const f of ficheiros('src')) {
    const fonte = ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true);
    const visitar = (n: ts.Node) => {
      if (ts.isCallExpression(n) && /^(t|tr)$/.test(n.expression.getText()) && n.arguments[0]) literais(n.arguments[0]);
      ts.forEachChild(n, visitar);
    };
    visitar(fonte);
  }
  expect([...falta]).toEqual([]);
});
