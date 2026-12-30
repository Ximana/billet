import { expect, test, type Browser, type Page } from '@playwright/test';
import { PrismaClient } from '@prisma/client';
import { CONTAS, PALAVRA_PASSE } from './dados';

const bd = new PrismaClient();
const titulo = `Ensaio ${Date.now()}`;
const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Luanda' }).format(new Date());

async function entrar(browser: Browser, email: string): Promise<Page> {
  const pagina = await (await browser.newContext()).newPage();
  await pagina.goto('/entrar');
  await pagina.locator('input[name="email"]').fill(email);
  await pagina.locator('input[name="palavraPasse"]').fill(PALAVRA_PASSE);
  await pagina.locator('form.autenticacao button[type="submit"]').click();
  await expect(pagina).not.toHaveURL(/\/entrar/);
  return pagina;
}

const evento = () => bd.evento.findFirstOrThrow({ where: { titulo } });

test.describe.serial('do evento à entrada', () => {
  test.afterAll(() => bd.$disconnect());

  test('o organizador cria um evento', async ({ browser }) => {
    const p = await entrar(browser, CONTAS.organizador.email);
    await p.goto('/vender/criar');
    await p.getByPlaceholder('Organizador', { exact: true }).fill('Organizador Ensaio');
    await p.getByPlaceholder('Nome do evento', { exact: true }).fill(titulo);
    await p.getByLabel('Data da sessão 1').fill(hoje);
    await p.getByLabel('Hora de início da sessão 1').fill('00:05');
    await p.getByLabel('Hora de fim da sessão 1').fill('23:55');
    await p.getByLabel('Local da sessão 1').fill('Centro de Convenções de Talatona');
    await p.getByLabel('Categoria da sessão 1').selectOption({ index: 1 });
    await p.getByLabel('Formato da sessão 1').selectOption({ index: 1 });
    // O formulário propõe dois tipos; o ensaio usa só o primeiro.
    await p.getByRole('button', { name: 'Remover tipo de ingresso VIP' }).click();
    await p.getByLabel('Nome do ingresso').fill('Normal');
    await p.getByLabel('Lugares').fill('20');
    await p.getByLabel('Preço em kwanzas').fill('5000');
    await p.locator('input[type="file"]').first().setInputFiles('public/imagens/eventos/business-summit.jpg');
    await p.getByPlaceholder('Descrição do evento').fill('Evento criado pelo teste de ponta a ponta, para verificar o percurso completo.');
    await p.getByPlaceholder('Contacto', { exact: true }).fill('923000000');
    await p.getByPlaceholder('Email', { exact: true }).fill(CONTAS.organizador.email);
    await p.getByPlaceholder('Coordenadas Bancárias').fill('AO06000600000100037131174');
    await p.getByRole('button', { name: 'Submeter' }).click();
    await expect(p.getByRole('button', { name: 'Criar outro evento' })).toBeVisible();
    expect((await evento()).estado).toBe('PENDENTE');
  });

  test('o administrador aprova o evento', async ({ browser }) => {
    const p = await entrar(browser, CONTAS.admin.email);
    await p.goto('/administracao/eventos');
    await p.locator('li.admin__item').filter({ hasText: titulo }).getByRole('button', { name: 'Aprovar' }).first().click();
    await expect.poll(async () => (await evento()).estado).toBe('PUBLICADO');
  });

  test('o comprador paga e recebe o ingresso', async ({ browser }) => {
    const p = await entrar(browser, CONTAS.comprador.email);
    await p.goto(`/evento/${(await evento()).slug}`);
    await p.getByRole('button', { name: /^Aumentar/ }).first().click();
    await p.getByRole('button', { name: 'Pagar', exact: true }).click();
    await expect(p).toHaveURL(/\/pagamento/);
    await p.getByPlaceholder('9XX XXX XXX').fill('923456789');
    await p.locator('.aceitar input[type="checkbox"]').check();
    await p.locator('.pagamento button.botao--verde.botao--largo').click();
    await expect(p.getByRole('heading', { name: 'Pagamento confirmado' })).toBeVisible();
    expect(await bd.ingresso.count({ where: { eventoId: (await evento()).id } })).toBe(1);
  });

  test('o organizador valida a entrada uma única vez', async ({ browser }) => {
    const { id, slug } = await evento();
    const { codigo } = await bd.ingresso.findFirstOrThrow({ where: { eventoId: id } });
    const p = await entrar(browser, CONTAS.organizador.email);
    await p.goto(`/vender/gerir/${slug}/entrada`);
    const campo = p.getByPlaceholder('BLT-XXXXXXXXXX');
    await campo.fill(codigo);
    await p.getByRole('button', { name: 'Validar' }).click();
    await expect(p.getByText('ENTRADA AUTORIZADA').first()).toBeVisible();
    await campo.fill(codigo);
    await p.getByRole('button', { name: 'Validar' }).click();
    await expect.poll(() => bd.entradaIngresso.count({ where: { ingresso: { eventoId: id } } })).toBe(1);
  });
});
