import { describe, expect, it } from 'vitest';
import {
  esquemaDecisao, esquemaEvento, esquemaOferta, esquemaPagamento, esquemaPedido, esquemaRedefinicao, esquemaRegisto,
  esquemaValidacao, esquemaVerificacao,
} from '@/servidor/validacao/esquemas';

const dias = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

const eventoBase = {
  organizador: 'Organizador', nome: 'Festival de Teste', local: 'Luanda', dataInicio: dias(30), dataFim: '',
  horaInicio: '09:00', horaFim: '17:00', categoria: 'teste', formato: 'Presencial', palavrasChave: 'a, b',
  contacto: '923 456 789', email: 'ORG@Teste.AO', iban: `ao06 ${'0'.repeat(21)}`, descricao: 'Descrição suficientemente longa.',
  ingressos: [{ nome: 'Normal', lugares: '100', preco: '5000' }],
};

describe('registo', () => {
  it('normaliza email e contacto', () => {
    const r = esquemaRegisto.parse({ nome: 'Ana Silva', email: '  ANA@Teste.ao ', contacto: '923 456 789', palavraPasse: 'umaPalavra1' });
    expect(r.email).toBe('ana@teste.ao');
    expect(r.contacto).toBe('923456789');
  });
  it('rejeita palavra-passe curta e contacto inválido', () => {
    const r = esquemaRegisto.safeParse({ nome: 'Ana Silva', email: 'ana@teste.ao', contacto: '12', palavraPasse: 'curta' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.map((i) => i.path[0]).sort()).toEqual(['contacto', 'palavraPasse']);
  });
});

describe('pedido', () => {
  const item = { eventoId: 'e', tipoId: 't', quantidade: 2 };
  it('aceita um pedido válido', () => expect(esquemaPedido.safeParse({ itens: [item] }).success).toBe(true));
  it('rejeita quantidade acima de 10 e pedidos vazios', () => {
    expect(esquemaPedido.safeParse({ itens: [{ ...item, quantidade: 11 }] }).success).toBe(false);
    expect(esquemaPedido.safeParse({ itens: [] }).success).toBe(false);
    expect(esquemaPedido.safeParse({ itens: [{ ...item, quantidade: 0 }] }).success).toBe(false);
  });
});

describe('pagamento', () => {
  it('Express exige telemóvel válido', () => {
    expect(esquemaPagamento.safeParse({ metodo: 'MULTICAIXA_EXPRESS', pedidoId: 'p', telemovel: '923456789' }).success).toBe(true);
    expect(esquemaPagamento.safeParse({ metodo: 'MULTICAIXA_EXPRESS', pedidoId: 'p', telemovel: '123' }).success).toBe(false);
    expect(esquemaPagamento.safeParse({ metodo: 'MULTICAIXA_EXPRESS', pedidoId: 'p' }).success).toBe(false);
  });
  it('referência não precisa de telemóvel; métodos desconhecidos falham', () => {
    expect(esquemaPagamento.safeParse({ metodo: 'REFERENCIA', pedidoId: 'p' }).success).toBe(true);
    expect(esquemaPagamento.safeParse({ metodo: 'CARTAO', pedidoId: 'p' }).success).toBe(false);
  });
});

describe('evento', () => {
  it('aceita e normaliza', () => {
    const r = esquemaEvento.parse(eventoBase);
    expect(r.iban).toBe(`AO06${'0'.repeat(21)}`);
    expect(r.email).toBe('org@teste.ao');
    expect(r.ingressos[0]).toEqual({ nome: 'Normal', lugares: 100, preco: 5000 });
  });
  const falha = (alteracao: object) => {
    const r = esquemaEvento.safeParse({ ...eventoBase, ...alteracao });
    return r.success ? null : r.error.issues[0].path[0];
  };
  it('rejeita data de início no passado', () => expect(falha({ dataInicio: '2020-01-01' })).toBe('dataInicio'));
  it('rejeita data final anterior à inicial', () => expect(falha({ dataFim: dias(10) })).toBe('dataFim'));
  it('rejeita tipos de ingresso com o mesmo nome', () => {
    expect(falha({ ingressos: [{ nome: 'VIP', lugares: 1, preco: 1 }, { nome: 'vip', lugares: 1, preco: 2 }] })).toBe('ingressos');
  });
  it('rejeita IBAN, formato e hora inválidos', () => {
    expect(falha({ iban: 'AO06123' })).toBe('iban');
    expect(falha({ formato: 'Outro' })).toBe('formato');
    expect(falha({ horaInicio: '25:00' })).toBe('horaInicio');
  });
  it('rejeita preços negativos e lugares a zero', () => {
    expect(falha({ ingressos: [{ nome: 'A', lugares: 0, preco: 1 }] })).toBe('ingressos');
    expect(falha({ ingressos: [{ nome: 'A', lugares: 1, preco: -1 }] })).toBe('ingressos');
  });
});

describe('administração e utilitários', () => {
  it('recusar exige motivo', () => {
    expect(esquemaDecisao.safeParse({ decisao: 'RECUSADO' }).success).toBe(false);
    expect(esquemaDecisao.safeParse({ decisao: 'RECUSADO', motivo: 'Imagem imprópria' }).success).toBe(true);
    expect(esquemaDecisao.safeParse({ decisao: 'PUBLICADO' }).success).toBe(true);
  });
  it('oferta converte a quantidade', () => {
    expect(esquemaOferta.parse({ tipoId: 't', quantidade: '3', email: 'A@B.co' })).toEqual({ tipoId: 't', quantidade: 3, email: 'a@b.co' });
  });
  it('código de ingresso é normalizado', () => {
    expect(esquemaValidacao.parse({ codigo: ' blt-abcdefgh23 ' }).codigo).toBe('BLT-ABCDEFGH23');
    expect(esquemaValidacao.safeParse({ codigo: 'XYZ' }).success).toBe(false);
  });
  it('tokens demasiado curtos são rejeitados', () => {
    expect(esquemaVerificacao.safeParse({ token: 'curto' }).success).toBe(false);
    expect(esquemaRedefinicao.safeParse({ token: 'x'.repeat(43), palavraPasse: 'umaPalavra1' }).success).toBe(true);
    expect(esquemaRedefinicao.safeParse({ token: 'x'.repeat(43), palavraPasse: 'curta' }).success).toBe(false);
  });
});
