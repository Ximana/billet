import { beforeEach, describe, expect, it } from 'vitest';
import {
  autenticarUtilizador, pedirRedefinicao, redefinirPalavraPasse, registarUtilizador, reenviarVerificacao, verificarEmail,
} from '@/servidor/servicos/utilizadores';
import { bd, limparBd } from '../ajuda/bd';
import { emailsEnviados, limparEmails, tokenDoUltimoEmail, ultimoEmail } from '../ajuda/emails';
import { erroDeAsync } from '../ajuda/erros';
import { PALAVRA_PASSE_TESTE, criarEventoDemo, criarUtilizador, tipoDe } from '../ajuda/fabricas';

const dados = { nome: 'Ana Silva', email: 'ana@teste.ao', contacto: '923456789', palavraPasse: 'Palavra#123' };

beforeEach(async () => {
  await limparBd();
  limparEmails();
});

describe('registo e verificação de email', () => {
  it('cria a conta por confirmar e envia a ligação de confirmação', async () => {
    const u = await registarUtilizador(dados);
    expect(u.emailVerificado).toBe(false);
    expect(emailsEnviados()).toHaveLength(1);
    expect(ultimoEmail()?.para).toBe('ana@teste.ao');
    expect(ultimoEmail()?.mensagem.assunto).toMatch(/Confirme/);
    expect(tokenDoUltimoEmail().length).toBeGreaterThan(20);
  });

  it('não guarda o token em claro nem a palavra-passe em claro', async () => {
    await registarUtilizador(dados);
    const token = tokenDoUltimoEmail();
    const v = await bd.verificacaoEmail.findFirstOrThrow();
    expect(v.tokenHash).not.toContain(token);
    const u = await bd.utilizador.findFirstOrThrow();
    expect(u.palavraPasseHash).not.toContain('Palavra#123');
  });

  it('rejeita emails repetidos com 409', async () => {
    await registarUtilizador(dados);
    expect(await erroDeAsync(registarUtilizador(dados))).toMatchObject({ estado: 409 });
  });

  it('confirma o email com o token e envia as boas-vindas', async () => {
    await registarUtilizador(dados);
    const token = tokenDoUltimoEmail();
    limparEmails();
    await verificarEmail(token);
    const u = await bd.utilizador.findFirstOrThrow();
    expect(u.emailVerificadoEm).not.toBeNull();
    expect(ultimoEmail()?.mensagem.assunto).toMatch(/Bem-vindo/);
  });

  it('o token só pode ser usado uma vez', async () => {
    await registarUtilizador(dados);
    const token = tokenDoUltimoEmail();
    await verificarEmail(token);
    expect(await erroDeAsync(verificarEmail(token))).toMatchObject({ estado: 400 });
  });

  it('tokens expirados e inventados são recusados', async () => {
    await registarUtilizador(dados);
    const token = tokenDoUltimoEmail();
    await bd.verificacaoEmail.updateMany({ data: { expiraEm: new Date(Date.now() - 1000) } });
    expect(await erroDeAsync(verificarEmail(token))).toMatchObject({ estado: 400 });
    expect(await erroDeAsync(verificarEmail('x'.repeat(43)))).toMatchObject({ estado: 400 });
  });

  it('reenviar invalida o token anterior', async () => {
    const u = await registarUtilizador(dados);
    const antigo = tokenDoUltimoEmail();
    await reenviarVerificacao(u.id);
    const novo = tokenDoUltimoEmail();
    expect(novo).not.toBe(antigo);
    expect(await erroDeAsync(verificarEmail(antigo))).toMatchObject({ estado: 400 });
    await expect(verificarEmail(novo)).resolves.toBeUndefined();
  });

  it('não reenvia a quem já confirmou', async () => {
    const u = await criarUtilizador({ verificado: true });
    expect(await erroDeAsync(reenviarVerificacao(u.id))).toMatchObject({ estado: 409 });
  });

  it('ingressos oferecidos ao email só passam para a conta depois de o email ser confirmado', async () => {
    const dono = await criarUtilizador();
    const evento = await criarEventoDemo({ donoId: dono.id });
    await bd.ingresso.create({
      data: { codigo: 'BLT-AAAAAAAAAA', eventoId: evento.id, tipoIngressoId: tipoDe(evento).id, emailDestinatario: 'ana@teste.ao', origem: 'OFERTA' },
    });

    const u = await registarUtilizador(dados);
    // Registar-se com o email de outra pessoa NÃO dá acesso aos ingressos dela.
    expect((await bd.ingresso.findFirstOrThrow()).utilizadorId).toBeNull();

    await verificarEmail(tokenDoUltimoEmail());
    const ingresso = await bd.ingresso.findFirstOrThrow();
    expect(ingresso.utilizadorId).toBe(u.id);
    expect(ingresso.emailDestinatario).toBeNull();
  });
});

describe('autenticação', () => {
  it('entra com as credenciais certas', async () => {
    const u = await criarUtilizador();
    await expect(autenticarUtilizador(u.email, PALAVRA_PASSE_TESTE)).resolves.toMatchObject({ id: u.id, emailVerificado: true });
  });

  it('palavra-passe errada e email desconhecido dão a mesma resposta (401)', async () => {
    const u = await criarUtilizador();
    const a = await erroDeAsync(autenticarUtilizador(u.email, 'errada'));
    const b = await erroDeAsync(autenticarUtilizador('ninguem@teste.ao', PALAVRA_PASSE_TESTE));
    expect(a).toMatchObject({ estado: 401 });
    expect(b).toMatchObject({ estado: 401 });
    expect(a.message).toBe(b.message);
  });
});

describe('redefinição de palavra-passe', () => {
  it('troca a palavra-passe, termina as sessões e invalida o token', async () => {
    const u = await criarUtilizador();
    const antes = u.sessoesDesde;
    await pedirRedefinicao(u.email);
    expect(ultimoEmail()?.mensagem.assunto).toMatch(/Redefinir/);
    const token = tokenDoUltimoEmail();

    await redefinirPalavraPasse(token, 'NovaPalavra#456');
    await expect(autenticarUtilizador(u.email, 'NovaPalavra#456')).resolves.toMatchObject({ id: u.id });
    expect(await erroDeAsync(autenticarUtilizador(u.email, PALAVRA_PASSE_TESTE))).toMatchObject({ estado: 401 });
    expect((await bd.utilizador.findUniqueOrThrow({ where: { id: u.id } })).sessoesDesde.getTime()).toBeGreaterThan(antes.getTime());
    expect(await erroDeAsync(redefinirPalavraPasse(token, 'Outra#78901'))).toMatchObject({ estado: 400 });
  });

  it('um email desconhecido não gera erro nem envia email', async () => {
    await expect(pedirRedefinicao('ninguem@teste.ao')).resolves.toBeUndefined();
    expect(emailsEnviados()).toHaveLength(0);
  });

  it('um novo pedido invalida a ligação anterior', async () => {
    const u = await criarUtilizador();
    await pedirRedefinicao(u.email);
    const antigo = tokenDoUltimoEmail();
    await pedirRedefinicao(u.email);
    expect(await erroDeAsync(redefinirPalavraPasse(antigo, 'NovaPalavra#456'))).toMatchObject({ estado: 400 });
  });
});
