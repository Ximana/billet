import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErroAplicacao } from '@/servidor/erros';
import { json, manipulador } from '@/servidor/http';
import { garantirVerificado } from '@/servidor/autenticacao/verificacao';
import { esquemaEntrada } from '@/servidor/validacao/esquemas';
import { erroDe } from '../ajuda/erros';

const contexto = { params: Promise.resolve({}) };
const pedido = (metodo: string, cabecalhos: Record<string, string> = {}) =>
  new Request('http://localhost/api/x', { method: metodo, headers: cabecalhos });

afterEach(() => vi.restoreAllMocks());

describe('manipulador', () => {
  it('devolve a resposta do handler e resolve os params', async () => {
    const h = manipulador<{ id: string }>(async (_r, { id }) => json({ id }));
    const res = await h(pedido('GET'), { params: Promise.resolve({ id: 'abc' }) });
    expect(await res.json()).toEqual({ id: 'abc' });
  });

  it('erros de validação viram 422 com os campos', async () => {
    const h = manipulador(async () => { esquemaEntrada.parse({ email: 'x', palavraPasse: '' }); return json({}); });
    const res = await h(pedido('POST'), contexto);
    expect(res.status).toBe(422);
    const corpo = await res.json();
    expect(corpo.campos.email).toBe('Email inválido.');
    expect(typeof corpo.erro).toBe('string');
  });

  it('ErroAplicacao mantém o estado e a mensagem', async () => {
    const h = manipulador(async () => { throw new ErroAplicacao('Já existe.', 409); });
    const res = await h(pedido('POST'), contexto);
    expect(res.status).toBe(409);
    expect((await res.json()).erro).toBe('Já existe.');
  });

  it('erros inesperados viram 500 sem expor detalhes', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const h = manipulador(async () => { throw new Error('segredo da base de dados'); });
    const res = await h(pedido('GET'), contexto);
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('segredo');
  });

  describe('verificação de origem (CSRF)', () => {
    const h = manipulador(async () => json({ ok: true }));
    it('bloqueia mutações vindas de outro site', async () => {
      const res = await h(pedido('POST', { origin: 'https://mau.example', 'x-forwarded-host': 'billet.ao' }), contexto);
      expect(res.status).toBe(403);
    });
    it('aceita a mesma origem, pedidos sem Origin e leituras', async () => {
      expect((await h(pedido('POST', { origin: 'https://billet.ao', 'x-forwarded-host': 'billet.ao' }), contexto)).status).toBe(200);
      expect((await h(pedido('POST'), contexto)).status).toBe(200);
      expect((await h(pedido('GET', { origin: 'https://mau.example', 'x-forwarded-host': 'billet.ao' }), contexto)).status).toBe(200);
    });
  });
});

describe('garantirVerificado', () => {
  const base = { id: '1', nome: 'Ana', email: 'a@b.co', papel: 'UTILIZADOR' as const };
  it('deixa passar quem confirmou o email', () => {
    expect(garantirVerificado({ ...base, emailVerificado: true }).id).toBe('1');
  });
  it('bloqueia com 403 quem ainda não confirmou', () => {
    const erro = erroDe(() => garantirVerificado({ ...base, emailVerificado: false }));
    expect(erro).toMatchObject({ estado: 403 });
    expect(erro?.message).toContain('Confirme');
  });
});
