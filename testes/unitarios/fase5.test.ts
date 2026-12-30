import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware } from '@/middleware';
import { linguas, noIdioma, semIdioma } from '@/i18n/enderecos';
import { juntar } from '@/utilitarios/sincronizacao';
import type { ItemCarrinho } from '@/tipos';

const pedir = (caminho: string, cookie?: string) => middleware(new NextRequest(`http://billet.test${caminho}`, { headers: cookie ? { cookie } : {} }));

describe('endereços por idioma', () => {
  it('o prefixo serve a página nesse idioma sem redireccionar', () => {
    const r = pedir('/en/sobre');
    expect(r.status).toBe(200);
    expect(r.headers.get('location')).toBeNull();
    expect(r.cookies.get('billet_idioma')?.value).toBe('en');
  });
  it('/pt-AO redirecciona para o endereço canónico', () => expect(pedir('/pt-AO/sobre').headers.get('location')).toBe('http://billet.test/sobre'));
  it('sem prefixo o cookie escolhe a versão', () => {
    expect(pedir('/sobre', 'billet_idioma=en').headers.get('x-middleware-rewrite')).toBe('http://billet.test/en/sobre');
    expect(pedir('/sobre').headers.get('x-middleware-rewrite')).toBe('http://billet.test/pt-AO/sobre');
  });
  it('constrói os endereços', () => {
    expect(semIdioma('/en')).toBe('/');
    expect(semIdioma('/entrar')).toBe('/entrar');
    expect(noIdioma('en', '/')).toBe('/en');
    expect(linguas('/sobre')).toEqual({ 'pt-AO': '/sobre', 'pt-PT': '/pt-PT/sobre', en: '/en/sobre', 'x-default': '/sobre' });
  });
});

describe('juntar favoritos e carrinho', () => {
  const item = (tipoId: string, quantidade: number) => ({ eventoId: 'e', tipoId, quantidade }) as ItemCarrinho;
  it('une sem repetir nem somar quantidades', () => {
    const r = juntar({ favoritos: ['a', 'b'], carrinho: [item('1', 2)] }, { favoritos: ['b', 'c'], carrinho: [item('1', 3), item('2', 1)] });
    expect(r.favoritos).toEqual(['b', 'c', 'a']);
    expect(r.carrinho.map((i) => [i.tipoId, i.quantidade])).toEqual([['1', 3], ['2', 1]]);
  });
});
