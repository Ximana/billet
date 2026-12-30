import { beforeEach, describe, expect, it } from 'vitest';
import { VERSAO_TERMOS } from '@/config/empresa';
import { DOCUMENTOS, documentoLegal, perguntas } from '@/conteudo';
import { criarPedido } from '@/servidor/servicos/pedidos';
import { registarUtilizador } from '@/servidor/servicos/utilizadores';
import { bd, limparBd } from '../ajuda/bd';
import { criarEventoDemo, criarUtilizador, tipoDe } from '../ajuda/fabricas';

beforeEach(limparBd);

describe('aceitação dos termos', () => {
  it('fica gravada no registo e na compra, com a versão e a data', async () => {
    const u = await registarUtilizador({ nome: 'Ana Silva', email: 'ana@teste.ao', contacto: '923456789', palavraPasse: 'umaPalavra1' });
    const conta = await bd.utilizador.findUniqueOrThrow({ where: { id: u.id } });
    expect(conta.termosVersao).toBe(VERSAO_TERMOS);
    expect(conta.termosAceitesEm).toBeInstanceOf(Date);

    const dono = await criarUtilizador();
    const evento = await criarEventoDemo({ donoId: dono.id });
    const p = await criarPedido(u.id, [{ eventoId: evento.slug, tipoId: tipoDe(evento).id, quantidade: 1 }], { termos: VERSAO_TERMOS });
    const pedido = await bd.pedido.findUniqueOrThrow({ where: { id: p.id } });
    expect(pedido.termosVersao).toBe(VERSAO_TERMOS);
    expect(pedido.termosAceitesEm).toBeInstanceOf(Date);
  });
});

describe('textos legais', () => {
  it('os três idiomas têm os mesmos documentos, secções e perguntas', () => {
    const forma = (i: string) => [...DOCUMENTOS.map((d) => documentoLegal(i, d).seccoes.map((s) => s.paragrafos.length)), perguntas(i).length];
    expect(forma('en')).toEqual(forma('pt-AO'));
    expect(forma('pt-PT')).toEqual(forma('pt-AO'));
    for (const i of ['pt-AO', 'pt-PT', 'en']) {
      expect(JSON.stringify(DOCUMENTOS.map((d) => documentoLegal(i, d)).concat(perguntas(i) as never))).not.toMatch(/\{\w+\}|undefined/);
    }
  });
});
