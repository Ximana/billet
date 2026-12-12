import { describe, expect, it } from 'vitest';
import { COMISSAO_PERCENTAGEM, PACOTES, limparPerfil, obterPacote, repartirCache } from '@/utilitarios/publicidade';
import {
  esquemaAccaoProposta, esquemaCampanha, esquemaDecisaoCampanha, esquemaDecisaoInfluenciador, esquemaInfluenciador,
  esquemaPagamentoPublicidade,
} from '@/servidor/validacao/esquemas';

const dias = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

const campanhaBase = {
  organizador: 'Organizador', nome: 'Festival de Teste', descricao: 'Descrição suficientemente longa.',
  local: 'Luanda', categoria: 'teste', formato: 'Presencial', dataInicio: dias(10), dataFim: dias(11), horario: '09h00 - 17h00',
  contacto: '923 456 789', email: 'ORG@Teste.AO', pacote: 'SITE',
};
const influenciadorBase = {
  nomeArtistico: 'Ana Star', nicho: 'música', cidade: 'Luanda',
  descricao: 'Criadora de conteúdo sobre música e eventos.', seguidores: 12000, instagram: '@anastar', cacheBase: 50000,
};

describe('pacotes e comissão', () => {
  it('tem três pacotes com preços crescentes', () => {
    expect(PACOTES.map((p) => p.id)).toEqual(['SITE', 'SITE_REDES', 'PREMIUM']);
    expect(PACOTES[0].preco).toBeLessThan(PACOTES[1].preco);
    expect(PACOTES[1].preco).toBeLessThan(PACOTES[2].preco);
    expect(obterPacote('PREMIUM').paginaInicial).toBe(true);
    expect(obterPacote('SITE').publicacoesRedes).toBe(0);
  });

  it('reparte o cachê: comissão + parte do influenciador = cachê', () => {
    for (const c of [5000, 12345, 99999, 1_000_001]) {
      const r = repartirCache(c);
      expect(r.comissao + r.influenciador).toBe(c);
    }
    expect(repartirCache(100_000)).toEqual({ comissao: (100_000 * COMISSAO_PERCENTAGEM) / 100, influenciador: 100_000 - (100_000 * COMISSAO_PERCENTAGEM) / 100 });
    expect(repartirCache(100_000, 10)).toEqual({ comissao: 10_000, influenciador: 90_000 });
  });
});

describe('limparPerfil', () => {
  it('aceita @nome, URL e nome simples', () => {
    expect(limparPerfil('@ana')).toBe('ana');
    expect(limparPerfil('https://instagram.com/ana/')).toBe('ana');
    expect(limparPerfil(' ana ')).toBe('ana');
    expect(limparPerfil('')).toBeNull();
    expect(limparPerfil(undefined)).toBeNull();
  });
});

describe('campanha', () => {
  it('aceita dados válidos e normaliza', () => {
    const c = esquemaCampanha.parse(campanhaBase);
    expect(c.email).toBe('org@teste.ao');
    expect(c.influenciadores).toEqual([]);
  });

  it('rejeita fim antes do início, pacote inválido e mais de 5 influenciadores', () => {
    expect(esquemaCampanha.safeParse({ ...campanhaBase, dataInicio: dias(11), dataFim: dias(10) }).success).toBe(false);
    expect(esquemaCampanha.safeParse({ ...campanhaBase, pacote: 'OURO' }).success).toBe(false);
    const seis = Array.from({ length: 6 }, (_, i) => ({ id: `i${i}` }));
    expect(esquemaCampanha.safeParse({ ...campanhaBase, influenciadores: seis }).success).toBe(false);
  });

  it('rejeita ofertas abaixo do cachê mínimo e ligações inválidas', () => {
    expect(esquemaCampanha.safeParse({ ...campanhaBase, influenciadores: [{ id: 'a', cache: 100 }] }).success).toBe(false);
    expect(esquemaCampanha.safeParse({ ...campanhaBase, formato: 'Online', ligacao: 'zoom' }).success).toBe(false);
    expect(esquemaCampanha.safeParse({ ...campanhaBase, formato: 'Online', ligacao: 'https://zoom.us/j/123' }).success).toBe(true);
  });
});

describe('influenciador', () => {
  it('aceita perfil válido', () => {
    expect(esquemaInfluenciador.safeParse(influenciadorBase).success).toBe(true);
  });
  it('exige pelo menos uma rede social e cachê mínimo', () => {
    expect(esquemaInfluenciador.safeParse({ ...influenciadorBase, instagram: undefined }).success).toBe(false);
    expect(esquemaInfluenciador.safeParse({ ...influenciadorBase, cacheBase: 10 }).success).toBe(false);
    expect(esquemaInfluenciador.safeParse({ ...influenciadorBase, seguidores: 5 }).success).toBe(false);
  });
});

describe('negociação e pagamento', () => {
  it('valida as acções da proposta', () => {
    expect(esquemaAccaoProposta.safeParse({ accao: 'ACEITAR' }).success).toBe(true);
    expect(esquemaAccaoProposta.safeParse({ accao: 'CONTRAPROPOR', valor: 80000 }).success).toBe(true);
    expect(esquemaAccaoProposta.safeParse({ accao: 'CONTRAPROPOR', valor: 10 }).success).toBe(false);
    expect(esquemaAccaoProposta.safeParse({ accao: 'MENSAGEM', texto: '  ' }).success).toBe(false);
    expect(esquemaAccaoProposta.safeParse({ accao: 'APAGAR' }).success).toBe(false);
  });

  it('valida o pagamento do serviço e do cachê', () => {
    expect(esquemaPagamentoPublicidade.safeParse({ metodo: 'REFERENCIA', alvo: 'CAMPANHA', id: 'x' }).success).toBe(true);
    expect(esquemaPagamentoPublicidade.safeParse({ metodo: 'MULTICAIXA_EXPRESS', telemovel: '923456789', alvo: 'PROPOSTA', id: 'x' }).success).toBe(true);
    expect(esquemaPagamentoPublicidade.safeParse({ metodo: 'MULTICAIXA_EXPRESS', alvo: 'PROPOSTA', id: 'x' }).success).toBe(false);
    expect(esquemaPagamentoPublicidade.safeParse({ metodo: 'REFERENCIA', alvo: 'OUTRO', id: 'x' }).success).toBe(false);
  });
});

describe('decisões do administrador', () => {
  it('exige motivo ao recusar campanhas e ao recusar/suspender influenciadores', () => {
    expect(esquemaDecisaoCampanha.safeParse({ decisao: 'ACTIVA' }).success).toBe(true);
    expect(esquemaDecisaoCampanha.safeParse({ decisao: 'RECUSADA' }).success).toBe(false);
    expect(esquemaDecisaoCampanha.safeParse({ decisao: 'RECUSADA', motivo: 'Conteúdo impróprio' }).success).toBe(true);
    expect(esquemaDecisaoInfluenciador.safeParse({ decisao: 'APROVADO' }).success).toBe(true);
    expect(esquemaDecisaoInfluenciador.safeParse({ decisao: 'SUSPENSO' }).success).toBe(false);
  });
});
