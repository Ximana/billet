import { describe, expect, it } from 'vitest';
import { esquemaAccaoPorta, esquemaEspaco, esquemaPedidoEspaco, esquemaPorta, esquemaValidacao, esquemaDecisaoEspaco } from '@/servidor/validacao/esquemas';
import { ligacaoWhatsApp } from '@/utilitarios/formatar';
import { mensagemBilhetes } from '@/utilitarios/bilhete';

const espaco = {
  nome: 'Salão Girassol', tipo: 'Salão de festas', descricao: 'Salão amplo com ar condicionado.', provincia: 'Luanda', cidade: 'Talatona',
  endereco: 'Rua das Flores', capacidade: 400, preco: 250000, comodidades: ['Palco'], contacto: '923 456 789', email: 'DONO@Teste.ao',
};

describe('validação de ingressos', () => {
  it('aceita o código puro, em minúsculas ou dentro de uma ligação', () => {
    expect(esquemaValidacao.parse({ codigo: ' blt-abcdefgh23 ' }).codigo).toBe('BLT-ABCDEFGH23');
    expect(esquemaValidacao.safeParse({ codigo: 'https://billet.ao/bilhete/BLT-ABCDEFGH23' }).success).toBe(true);
    expect(esquemaValidacao.safeParse({ codigo: 'XYZ' }).success).toBe(false);
  });
});

describe('venda à porta', () => {
  it('valida quantidade, email e contacto opcionais', () => {
    expect(esquemaPorta.safeParse({ tipoId: 'a', quantidade: 2 }).success).toBe(true);
    expect(esquemaPorta.safeParse({ tipoId: 'a', quantidade: 2, email: '', contacto: '' }).success).toBe(true);
    expect(esquemaPorta.safeParse({ tipoId: 'a', quantidade: 0 }).success).toBe(false);
    expect(esquemaPorta.safeParse({ tipoId: 'a', quantidade: 2, email: 'x' }).success).toBe(false);
    expect(esquemaPorta.safeParse({ tipoId: 'a', quantidade: 2, contacto: '123' }).success).toBe(false);
    expect(esquemaAccaoPorta.safeParse({ accao: 'ENTRAR' }).success).toBe(true);
    expect(esquemaAccaoPorta.safeParse({ accao: 'OUTRA' }).success).toBe(false);
  });
});

describe('WhatsApp', () => {
  it('prefixa +244 em números angolanos e deixa escolher o contacto sem número', () => {
    expect(ligacaoWhatsApp('olá', '923 456 789')).toMatch(/^https:\/\/wa\.me\/244923456789\?text=/);
    expect(ligacaoWhatsApp('olá', '244923456789')).toMatch(/^https:\/\/wa\.me\/244923456789\?text=/);
    expect(ligacaoWhatsApp('olá')).toMatch(/^https:\/\/wa\.me\/\?text=/);
  });
  it('a mensagem leva uma ligação por bilhete', () => {
    const m = mensagemBilhetes('https://billet.ao', [{ codigo: 'BLT-AAAAAAAAAA', evento: 'Festa', tipo: 'VIP' }, { codigo: 'BLT-BBBBBBBBBB', evento: 'Festa', tipo: 'VIP' }]);
    expect(m).toContain('https://billet.ao/bilhete/BLT-AAAAAAAAAA');
    expect(m).toContain('https://billet.ao/bilhete/BLT-BBBBBBBBBB');
  });
});

describe('espaços', () => {
  it('aceita um espaço válido e normaliza', () => {
    const e = esquemaEspaco.parse(espaco);
    expect(e.email).toBe('dono@teste.ao');
    expect(e.contacto).toBe('923456789');
    expect(esquemaEspaco.parse({ ...espaco, preco: null }).preco).toBeUndefined();
  });
  it('rejeita tipo, província, capacidade e preço inválidos', () => {
    expect(esquemaEspaco.safeParse({ ...espaco, tipo: 'Castelo' }).success).toBe(false);
    expect(esquemaEspaco.safeParse({ ...espaco, provincia: 'Atlântida' }).success).toBe(false);
    expect(esquemaEspaco.safeParse({ ...espaco, capacidade: 0 }).success).toBe(false);
    expect(esquemaEspaco.safeParse({ ...espaco, preco: 10 }).success).toBe(false);
    expect(esquemaEspaco.safeParse({ ...espaco, comodidades: ['Piscina de lava'] }).success).toBe(false);
  });
  it('pedido de informação e decisão do administrador', () => {
    expect(esquemaPedidoEspaco.safeParse({ mensagem: 'Está livre a 20/12?' }).success).toBe(true);
    expect(esquemaPedidoEspaco.safeParse({ mensagem: 'ok' }).success).toBe(false);
    expect(esquemaDecisaoEspaco.safeParse({ decisao: 'PUBLICADO' }).success).toBe(true);
    expect(esquemaDecisaoEspaco.safeParse({ decisao: 'RECUSADO' }).success).toBe(false);
  });
});
