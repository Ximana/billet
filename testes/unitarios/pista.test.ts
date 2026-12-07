import { describe, expect, it } from 'vitest';
import { codificarPista, lerPista } from '@/utilitarios/pista';

describe('pista de sessão (cookie de interface)', () => {
  it('ida e volta, incluindo acentos e emojis', () => {
    for (const nome of ['Ana Silva', 'João Conceição', 'Zé 🎉 Ximana']) {
      expect(lerPista(codificarPista({ nome, emailVerificado: true, papel: 'ADMIN' }))).toEqual({ nome, emailVerificado: true, papel: 'ADMIN' });
    }
    expect(lerPista(codificarPista({ nome: 'Ana', emailVerificado: false, papel: 'UTILIZADOR' }))).toMatchObject({ emailVerificado: false, papel: 'UTILIZADOR' });
  });

  it('só usa caracteres seguros em cookies (sem ponto e vírgula, espaços, "=" nem "+")', () => {
    expect(codificarPista({ nome: 'Ana; Silva = ç', emailVerificado: true, papel: 'UTILIZADOR' })).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('valores ausentes, corrompidos ou forjados dão null (nunca lançam)', () => {
    expect(lerPista(undefined)).toBeNull();
    expect(lerPista('')).toBeNull();
    expect(lerPista('isto-não-é-base64!!!')).toBeNull();
    expect(lerPista(btoa('{"n":123}'))).toBeNull();
    expect(lerPista(btoa('não é json'))).toBeNull();
  });

  it('limita o tamanho do nome', () => {
    const r = lerPista(codificarPista({ nome: 'x'.repeat(500), emailVerificado: true, papel: 'UTILIZADOR' }));
    expect(r?.nome.length).toBe(120);
  });
});
