import { describe, expect, it, vi } from 'vitest';
// @ts-expect-error o ficheiro de configuração do Next não tem tipos
import configuracaoNext from '../../next.config.mjs';
import { ocultar } from '@/servidor/alertas';
import { somarAoCarrinho } from '@/utilitarios/carrinho';
import type { ItemCarrinho } from '@/tipos';

type Regra = { source: string; headers: { key: string; value: string }[] };
const configuracao = configuracaoNext as { headers: () => Promise<Regra[]> };
const item = (quantidade: number, limite?: number) => ({ eventoId: 'e', tipoId: 't', quantidade, limite }) as ItemCarrinho;

describe('limite por compra no carrinho (F1.9)', () => {
  it('somar repetidas vezes não passa o limite do tipo', () => {
    expect(somarAoCarrinho([item(4, 6)], [item(4, 6)])[0].quantidade).toBe(6);
  });
  it('sem limite definido usa 10 e não altera o carrinho original', () => {
    const antes = [item(8)];
    expect(somarAoCarrinho(antes, [item(8)])[0].quantidade).toBe(10);
    expect(antes[0].quantidade).toBe(8);
  });
});

describe('cabeçalhos de segurança (F1.1 e F1.8)', () => {
  const cabecalhos = async () => {
    const regras = await configuracao.headers();
    return Object.fromEntries(regras.find((r) => r.source === '/:path*')!.headers.map((h) => [h.key, h.value]));
  };
  it('a própria página pode usar a câmara (leitor de entradas)', async () => {
    expect((await cabecalhos())['Permissions-Policy']).toContain('camera=(self)');
  });
  it('em produção há política de conteúdo', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect((await cabecalhos())['Content-Security-Policy-Report-Only']).toContain("default-src 'self'");
  });
});

describe('alertas de erro', () => {
  it('não levam emails, telefones nem IBAN', () => {
    const texto = ocultar('falhou para ana@exemplo.ao, 923456789, AO06000600000100037131174');
    expect(texto).toBe('falhou para [email], [telefone], [iban]');
  });
});
