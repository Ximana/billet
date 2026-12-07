import { createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { assinaturaWebhookValida, obterFornecedor } from '@/servidor/pagamentos/fornecedor';
import { fornecedorSimulado } from '@/servidor/pagamentos/simulado';
import { erroDe } from '../ajuda/erros';

const atras = (ms: number) => new Date(Date.now() - ms);

describe('fornecedor simulado', () => {
  it('Express: pendente e depois confirmado ao fim de 8 s', async () => {
    const { referenciaExterna } = await fornecedorSimulado.iniciarExpress({ pagamentoId: 'p', montante: 1, descricao: '' }, '923456789');
    expect(await fornecedorSimulado.consultar(referenciaExterna, atras(2_000))).toBe('PENDENTE');
    expect(await fornecedorSimulado.consultar(referenciaExterna, atras(9_000))).toBe('CONFIRMADO');
  });

  it('números terminados em 0000 são recusados', async () => {
    const { referenciaExterna } = await fornecedorSimulado.iniciarExpress({ pagamentoId: 'p', montante: 1, descricao: '' }, '923450000');
    expect(await fornecedorSimulado.consultar(referenciaExterna, atras(4_000))).toBe('FALHADO');
  });

  it('referência: entidade fixa, 9 dígitos e confirmação ao fim de 20 s', async () => {
    const r = await fornecedorSimulado.gerarReferencia({ pagamentoId: 'p', montante: 1, descricao: '' });
    expect(r.entidade).toBe('11223');
    expect(r.referencia).toMatch(/^\d{9}$/);
    expect(await fornecedorSimulado.consultar(r.referenciaExterna, atras(10_000))).toBe('PENDENTE');
    expect(await fornecedorSimulado.consultar(r.referenciaExterna, atras(21_000))).toBe('CONFIRMADO');
  });
});

describe('obterFornecedor', () => {
  it('devolve o simulado por omissão', () => expect(obterFornecedor()).toBe(fornecedorSimulado));

  it('recusa fornecedores desconhecidos', () => {
    vi.stubEnv('PAGAMENTOS_FORNECEDOR', 'outro');
    expect(erroDe(() => obterFornecedor())).toMatchObject({ estado: 503 });
  });

  it('em produção só aceita o simulado se for explicitamente permitido', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('PERMITIR_PAGAMENTOS_SIMULADOS', '');
    expect(erroDe(() => obterFornecedor())).toMatchObject({ estado: 503 });
    vi.stubEnv('PERMITIR_PAGAMENTOS_SIMULADOS', 'true');
    expect(obterFornecedor()).toBe(fornecedorSimulado);
  });
});

describe('assinatura do webhook', () => {
  const corpo = JSON.stringify({ referenciaExterna: 'X', estado: 'CONFIRMADO' });
  const assinar = (c: string, segredo = 'segredo-webhook-testes') => createHmac('sha256', segredo).update(c).digest('hex');

  it('aceita a assinatura correcta', () => expect(assinaturaWebhookValida(corpo, assinar(corpo))).toBe(true));
  it('rejeita corpo alterado', () => expect(assinaturaWebhookValida(corpo + ' ', assinar(corpo))).toBe(false));
  it('rejeita segredo errado, assinatura em falta e lixo', () => {
    expect(assinaturaWebhookValida(corpo, assinar(corpo, 'outro'))).toBe(false);
    expect(assinaturaWebhookValida(corpo, null)).toBe(false);
    expect(assinaturaWebhookValida(corpo, 'zz')).toBe(false);
  });
  it('sem segredo configurado nada é aceite', () => {
    vi.stubEnv('PAGAMENTOS_SEGREDO_WEBHOOK', '');
    expect(assinaturaWebhookValida(corpo, assinar(corpo, ''))).toBe(false);
  });
});
