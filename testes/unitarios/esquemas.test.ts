import { describe, expect, it } from 'vitest';
import {
  esquemaDecisao, esquemaEvento, esquemaOferta, esquemaPagamento, esquemaPedido, esquemaRedefinicao, esquemaRegisto,
  esquemaValidacao, esquemaVerificacao,
} from '@/servidor/validacao/esquemas';

const dias = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

const eventoBase = {
  organizador: 'Organizador', nome: 'Festival de Teste',
  sessoes: [{ data: dias(30), horaInicio: '09:00', horaFim: '17:00', local: 'Luanda', categoria: 'teste', formato: 'Presencial' }],
  palavrasChave: 'a, b',
  contacto: '923 456 789', email: 'ORG@Teste.AO', iban: `ao06 ${'0'.repeat(21)}`, descricao: 'Descrição suficientemente longa.',
  ingressos: [{ nome: 'Normal', lugares: '100', preco: '5000' }],
};

describe('registo', () => {
  it('normaliza email e contacto', () => {
    const r = esquemaRegisto.parse({ aceitaTermos: true, nome: 'Ana Silva', email: '  ANA@Teste.ao ', contacto: '923 456 789', palavraPasse: 'umaPalavra1' });
    expect(r.email).toBe('ana@teste.ao');
    expect(r.contacto).toBe('923456789');
  });
  it('rejeita palavra-passe curta e contacto inválido', () => {
    const r = esquemaRegisto.safeParse({ aceitaTermos: true, nome: 'Ana Silva', email: 'ana@teste.ao', contacto: '12', palavraPasse: 'curta' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.map((i) => i.path[0]).sort()).toEqual(['contacto', 'palavraPasse']);
  });
});

describe('pedido', () => {
  const item = { eventoId: 'e', tipoId: 't', quantidade: 2 };
  it('exige a aceitação dos termos', () => expect(esquemaPedido.safeParse({ itens: [item] }).success).toBe(false));
  it('aceita um pedido válido', () => expect(esquemaPedido.safeParse({ aceitaTermos: true, itens: [item] }).success).toBe(true));
  it('rejeita quantidade acima de 50 e pedidos vazios', () => {
    expect(esquemaPedido.safeParse({ aceitaTermos: true, itens: [{ ...item, quantidade: 51 }] }).success).toBe(false);
    expect(esquemaPedido.safeParse({ aceitaTermos: true, itens: [] }).success).toBe(false);
    expect(esquemaPedido.safeParse({ aceitaTermos: true, itens: [{ ...item, quantidade: 0 }] }).success).toBe(false);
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
    expect(r.ingressos[0]).toEqual({ nome: 'Normal', descricao: undefined, lugares: 100, preco: 5000, limiteCompra: 10 });
  });
  const falha = (alteracao: object) => {
    const r = esquemaEvento.safeParse({ ...eventoBase, ...alteracao });
    return r.success ? null : r.error.issues[0].path[0];
  };
  const sessao = (data: string, horaInicio = '09:00', horaFim = '17:00', local = 'Luanda', formato = 'Presencial', categoria = 'teste') => ({ data, horaInicio, horaFim, local, categoria, formato });
  it('rejeita sessões com data no passado', () => expect(falha({ sessoes: [sessao('2020-01-01')] })).toBe('sessoes'));
  it('aceita vários dias, horários e locais', () => {
    const r = esquemaEvento.safeParse({ ...eventoBase, sessoes: [sessao(dias(30)), sessao(dias(31), '14:00', '22:00', 'Benguela'), sessao(dias(32), '10:00', '12:00', 'Huambo')] });
    expect(r.success).toBe(true);
  });
  it('cada sessão tem a sua categoria e o seu formato (ex.: dias presenciais e um online)', () => {
    const r = esquemaEvento.parse({ ...eventoBase, sessoes: [sessao(dias(30)), sessao(dias(31)), sessao(dias(32), '10:00', '12:00', 'Zoom', 'Online', 'conferencias')] });
    expect(r.sessoes.map((s) => [s.formato, s.categoria])).toEqual([['Presencial', 'teste'], ['Presencial', 'teste'], ['Online', 'conferencias']]);
  });
  it('rejeita sessão sem categoria ou sem formato, ou com formato inválido', () => {
    const { categoria: _c, ...semCategoria } = sessao(dias(30));
    const { formato: _f, ...semFormato } = sessao(dias(30));
    expect(falha({ sessoes: [semCategoria] })).toBe('sessoes');
    expect(falha({ sessoes: [semFormato] })).toBe('sessoes');
    expect(falha({ sessoes: [sessao(dias(30), '09:00', '17:00', 'Luanda', 'Outro')] })).toBe('sessoes');
  });
  it('rejeita sessões repetidas e sem sessões', () => {
    expect(falha({ sessoes: [sessao(dias(30)), sessao(dias(30))] })).toBe('sessoes');
    expect(falha({ sessoes: [] })).toBe('sessoes');
  });
  it('rejeita sessão com fim antes do início', () => expect(falha({ sessoes: [sessao(dias(30), '18:00', '09:00')] })).toBe('sessoes'));
  it('aceita tipos de ingresso personalizados com descrição e limite', () => {
    const r = esquemaEvento.parse({ ...eventoBase, ingressos: [{ nome: 'Camarote A', descricao: 'Vista para o palco, bebida incluída', lugares: 20, preco: 150000, limiteCompra: 4 }] });
    expect(r.ingressos[0]).toMatchObject({ nome: 'Camarote A', descricao: 'Vista para o palco, bebida incluída', limiteCompra: 4 });
  });
  it('rejeita tipos de ingresso com o mesmo nome', () => {
    expect(falha({ ingressos: [{ nome: 'VIP', lugares: 1, preco: 1 }, { nome: 'vip', lugares: 1, preco: 2 }] })).toBe('ingressos');
  });
  it('rejeita IBAN e hora inválidos', () => {
    expect(falha({ iban: 'AO06123' })).toBe('iban');
    expect(falha({ sessoes: [sessao(dias(30), '25:00')] })).toBe('sessoes');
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
