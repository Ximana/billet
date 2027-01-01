import { beforeEach, describe, expect, it } from 'vitest';
import {
  alterarPapel, contarPendencias, decidirEvento, listarEmails, listarReembolsos, listarUtilizadores, marcarReembolsado, obterResumo,
} from '@/servidor/servicos/administracao';
import { bd, limparBd } from '../ajuda/bd';
import { emailsEnviados, limparEmails, ultimoEmail } from '../ajuda/emails';
import { erroDeAsync } from '../ajuda/erros';
import { criarEventoDemo, criarUtilizador, tipoDe } from '../ajuda/fabricas';

type Utilizador = Awaited<ReturnType<typeof criarUtilizador>>;
let dono: Utilizador;
let admin: Utilizador;

const estadoDe = async (id: string) => (await bd.evento.findUniqueOrThrow({ where: { id } })).estado;

beforeEach(async () => {
  await limparBd();
  limparEmails();
  dono = await criarUtilizador({ nome: 'Dono Silva' });
  admin = await criarUtilizador({ papel: 'ADMIN' });
});

describe('decidirEvento', () => {
  it('aprovar publica o evento e avisa o organizador', async () => {
    const e = await criarEventoDemo({ donoId: dono.id, estado: 'PENDENTE' });
    await decidirEvento(e.slug, 'PUBLICADO');
    expect(await estadoDe(e.id)).toBe('PUBLICADO');
    expect(ultimoEmail()).toMatchObject({ para: dono.email });
    expect(ultimoEmail()?.mensagem.assunto).toContain('Evento aprovado');
  });

  it('recusar guarda o motivo e envia-o ao organizador; aprovar depois limpa o motivo', async () => {
    const e = await criarEventoDemo({ donoId: dono.id, estado: 'PENDENTE' });
    await decidirEvento(e.slug, 'RECUSADO', 'Imagem imprópria');
    expect(await bd.evento.findUniqueOrThrow({ where: { id: e.id } })).toMatchObject({ estado: 'RECUSADO', motivoRecusa: 'Imagem imprópria' });
    expect(ultimoEmail()?.mensagem.texto).toContain('Imagem imprópria');

    await decidirEvento(e.slug, 'PUBLICADO');
    expect(await bd.evento.findUniqueOrThrow({ where: { id: e.id } })).toMatchObject({ estado: 'PUBLICADO', motivoRecusa: null });
  });

  it('arquivar e republicar não enviam emails', async () => {
    const e = await criarEventoDemo({ donoId: dono.id, estado: 'PUBLICADO' });
    await decidirEvento(e.slug, 'ARQUIVADO');
    expect(await estadoDe(e.id)).toBe('ARQUIVADO');
    await decidirEvento(e.slug, 'PUBLICADO');
    expect(await estadoDe(e.id)).toBe('PUBLICADO');
    expect(emailsEnviados()).toHaveLength(0);
  });

  it('rejeita transições inválidas e eventos inexistentes', async () => {
    const publicado = await criarEventoDemo({ donoId: dono.id, estado: 'PUBLICADO' });
    const pendente = await criarEventoDemo({ donoId: dono.id, estado: 'PENDENTE' });
    expect(await erroDeAsync(decidirEvento(publicado.slug, 'RECUSADO', 'x'))).toMatchObject({ estado: 409 });
    expect(await erroDeAsync(decidirEvento(pendente.slug, 'ARQUIVADO'))).toMatchObject({ estado: 409 });
    expect(await erroDeAsync(decidirEvento('nao-existe', 'PUBLICADO'))).toMatchObject({ estado: 404 });
    expect(await estadoDe(publicado.id)).toBe('PUBLICADO');
  });

  it('um evento arquivado deixa de aceitar pedidos mas mantém os dados', async () => {
    const e = await criarEventoDemo({ donoId: dono.id, estado: 'PUBLICADO' });
    await decidirEvento(e.slug, 'ARQUIVADO');
    expect(await bd.tipoIngresso.count({ where: { eventoId: e.id } })).toBe(1);
  });
});

describe('reembolsos', () => {
  const pedidoReembolsar = (utilizadorId: string, estado: 'REEMBOLSAR' | 'PAGO' = 'REEMBOLSAR') =>
    bd.pedido.create({ data: { utilizadorId, total: 20000, expiraEm: new Date(), estado } });

  it('lista os pedidos a reembolsar com os dados do cliente', async () => {
    const cliente = await criarUtilizador({ nome: 'Cliente Lima' });
    await pedidoReembolsar(cliente.id);
    await pedidoReembolsar(cliente.id, 'PAGO'); // não aparece
    const lista = await listarReembolsos();
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ estado: 'REEMBOLSAR', total: 20000, cliente: { nome: 'Cliente Lima', email: cliente.email } });
  });

  it('marcar como reembolsado avisa o cliente e só funciona uma vez', async () => {
    const cliente = await criarUtilizador();
    const p = await pedidoReembolsar(cliente.id);
    await marcarReembolsado(p.id);
    expect((await bd.pedido.findUniqueOrThrow({ where: { id: p.id } })).estado).toBe('REEMBOLSADO');
    expect(ultimoEmail()).toMatchObject({ para: cliente.email });
    expect(ultimoEmail()?.mensagem.assunto).toBe('Reembolso concluído');
    expect(await erroDeAsync(marcarReembolsado(p.id))).toMatchObject({ estado: 409 });
  });

  it('não reembolsa pedidos normais nem inexistentes', async () => {
    const p = await pedidoReembolsar(dono.id, 'PAGO');
    expect(await erroDeAsync(marcarReembolsado(p.id))).toMatchObject({ estado: 409 });
    expect(await erroDeAsync(marcarReembolsado('nao-existe'))).toMatchObject({ estado: 404 });
  });
});

describe('utilizadores', () => {
  it('ninguém altera o seu próprio papel', async () => {
    expect(await erroDeAsync(alterarPapel(admin.id, 'UTILIZADOR', admin.id))).toMatchObject({ estado: 403 });
    expect((await bd.utilizador.findUniqueOrThrow({ where: { id: admin.id } })).papel).toBe('ADMIN');
  });

  it('um administrador promove e despromove outros', async () => {
    await alterarPapel(dono.id, 'ADMIN', admin.id);
    expect((await bd.utilizador.findUniqueOrThrow({ where: { id: dono.id } })).papel).toBe('ADMIN');
    await alterarPapel(dono.id, 'UTILIZADOR', admin.id);
    expect((await bd.utilizador.findUniqueOrThrow({ where: { id: dono.id } })).papel).toBe('UTILIZADOR');
    expect(await erroDeAsync(alterarPapel('nao-existe', 'ADMIN', admin.id))).toMatchObject({ estado: 404 });
  });

  it('pesquisa por nome ou email (sem distinguir maiúsculas) e mostra o estado de verificação', async () => {
    await criarUtilizador({ nome: 'Maria Por Confirmar', verificado: false });
    const achados = await listarUtilizadores('MARIA');
    expect(achados).toHaveLength(1);
    expect(achados[0]).toMatchObject({ nome: 'Maria Por Confirmar', emailVerificado: false });
    expect((await listarUtilizadores(dono.email.toUpperCase()))).toHaveLength(1);
    expect(await listarUtilizadores('ninguem-assim')).toHaveLength(0);
  });
});

describe('resumo', () => {
  it('soma a receita (só vendas pagas, sem o devolvido), conta pendências e emails falhados', async () => {
    const cliente = await criarUtilizador();
    const tipo = tipoDe(await criarEventoDemo({ donoId: dono.id, estado: 'ARQUIVADO' }));
    const pedido = (estado: 'PAGO' | 'REEMBOLSAR' | 'PENDENTE', total: number) =>
      bd.pedido.create({ data: { utilizadorId: cliente.id, total, expiraEm: new Date(), estado, itens: { create: [{ tipoIngressoId: tipo.id, quantidade: 2, devolvidos: estado === 'PAGO' ? 1 : 0, precoUnitario: total / 2 }] } } });
    await pedido('PAGO', 20000);
    await pedido('REEMBOLSAR', 5000);
    await pedido('PENDENTE', 99999); // não conta
    await criarEventoDemo({ donoId: dono.id, estado: 'PENDENTE' });
    await criarEventoDemo({ donoId: dono.id, estado: 'PUBLICADO' });
    await bd.email.create({ data: { para: 'a@b.co', assunto: 'x', html: 'x', texto: 'x', estado: 'FALHADO', tentativas: 5 } });

    const r = await obterResumo();
    expect(r).toMatchObject({ utilizadores: 3, receita: 10000, emailsFalhados: 1, pendencias: { eventos: 1, reembolsos: 1 } });
    expect(r.eventos).toMatchObject({ PENDENTE: 1, PUBLICADO: 1 });
    expect(await contarPendencias()).toEqual({ eventos: 1, reembolsos: 1, campanhas: 0, influenciadores: 0, lugares: 0 });
  });

  it('lista os emails filtrando por estado', async () => {
    const base = { para: 'a@b.co', assunto: 'x', html: 'x', texto: 'x' };
    await bd.email.create({ data: { ...base, estado: 'FALHADO' } });
    await bd.email.create({ data: { ...base, estado: 'ENVIADO' } });
    expect(await listarEmails()).toHaveLength(2);
    expect(await listarEmails('FALHADO')).toHaveLength(1);
  });
});
