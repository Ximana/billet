import { expect, test } from '@playwright/test';

/** As páginas públicas nos três idiomas, no tamanho de ecrã de cada projecto. */
const IDIOMAS = [['', 'pt-AO'], ['/pt-PT', 'pt-PT'], ['/en', 'en']] as const;
const PAGINAS = ['/', '/categorias', '/entrar', '/registar', '/contacto', '/perguntas-frequentes', '/sobre', '/lugares', '/publicitar', '/carrinho', '/legal/termos'];

for (const [prefixo, idioma] of IDIOMAS) {
  test(`páginas públicas em ${idioma}`, async ({ page }) => {
    const erros: string[] = [];
    page.on('pageerror', (e) => erros.push(e.message));
    for (const caminho of PAGINAS) {
      const url = `${prefixo}${caminho}`.replace(/(.)\/$/, '$1');
      const resposta = await page.goto(url);
      expect.soft(resposta?.status(), url).toBe(200);
      await expect.soft(page.locator('html'), url).toHaveAttribute('lang', idioma);
      await expect.soft(page.locator('h1').first(), url).toBeAttached();
      const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect.soft(sobra, `${url}: deslocação horizontal`).toBeLessThanOrEqual(1);
    }
    expect(erros).toEqual([]);
  });
}
