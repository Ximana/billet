import { describe, expect, it } from 'vitest';
import { modelos } from '@/servidor/email/modelos';

describe('modelos de email', () => {
  it('escapa HTML introduzido pelos utilizadores', () => {
    const m = modelos.eventoSubmetido({ nome: '<b>Ana</b>', evento: '<script>alert(1)</script>' });
    expect(m.html).not.toContain('<script>');
    expect(m.html).toContain('&lt;script&gt;');
  });

  it('as ligações usam APP_URL', () => {
    const m = modelos.verificarEmail({ nome: 'Ana Silva', url: 'https://billet.teste/verificar-email?token=abc' });
    expect(m.html).toContain('https://billet.teste/verificar-email?token=abc');
    expect(m.texto).toContain('https://billet.teste/verificar-email?token=abc');
    expect(m.assunto).toMatch(/Confirme/);
  });

  it('confirmação de compra: um anexo QR por ingresso, referenciado por cid', () => {
    const ingresso = (codigo: string) => ({ titulo: 'Show', tipo: 'VIP', codigo, local: 'Luanda', periodo: '10 de Maio de 2030', horario: '20h00', qrBase64: 'AAAA' });
    const m = modelos.confirmacaoCompra({ nome: 'Ana', total: 20000, ingressos: [ingresso('BLT-AAAAAAAAAA'), ingresso('BLT-BBBBBBBBBB')] });
    expect(m.anexos?.map((a) => a.cid)).toEqual(['qr-BLT-AAAAAAAAAA', 'qr-BLT-BBBBBBBBBB']);
    expect(m.html).toContain('cid:qr-BLT-AAAAAAAAAA');
    expect(m.texto).toContain('BLT-BBBBBBBBBB');
    expect(m.texto).toContain('20.000,00 Kz');
  });

  it('decisão sobre o evento: recusa inclui o motivo, aprovação inclui a ligação', () => {
    const recusado = modelos.eventoDecidido({ nome: 'Ana', evento: 'Festa', slug: 'festa-1', aprovado: false, motivo: 'Imagem imprópria' });
    expect(recusado.texto).toContain('Imagem imprópria');
    const aprovado = modelos.eventoDecidido({ nome: 'Ana', evento: 'Festa', slug: 'festa-1', aprovado: true });
    expect(aprovado.texto).toContain('https://billet.teste/evento/festa-1');
  });

  it('redefinição indica a validade e usa ortografia anterior ao AO90', () => {
    const m = modelos.redefinirPalavraPasse({ nome: 'Ana', url: 'https://billet.teste/x' });
    expect(m.texto).toContain('1 hora');
    expect(modelos.reembolsoPendente({ nome: 'Ana', total: 5000 }).texto).toContain('Lamentamos');
  });
});
