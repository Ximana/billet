import { defineConfig, devices } from '@playwright/test';
import { loadEnvConfig } from '@next/env';

loadEnvConfig(process.cwd(), false);
const PORTA = 3100;
const url = `http://localhost:${PORTA}`;
/** No CI o iPhone usa o WebKit (motor do Safari); localmente usa o Chromium, a não ser que se peça. */
const webkit = !!(process.env.CI || process.env.E2E_WEBKIT);

/** Testes de ponta a ponta. Correr depois de `npm run build`, sempre contra uma base de dados local. */
export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/preparar.ts',
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 30_000 },
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: url, locale: 'pt-AO', timezoneId: 'Africa/Luanda', trace: 'retain-on-failure' },
  projects: [
    { name: 'computador', use: { ...devices['Desktop Chrome'] } },
    { name: 'android', use: { ...devices['Pixel 7'] } },
    { name: 'iphone', use: { ...devices['iPhone 14'], ...(!webkit && { defaultBrowserType: 'chromium' as const }) } },
  ],
  webServer: {
    command: `npx next start -p ${PORTA}`,
    url,
    reuseExistingServer: false,
    env: {
      APP_URL: url,
      PAGAMENTOS_FORNECEDOR: 'simulado',
      PERMITIR_PAGAMENTOS_SIMULADOS: 'true',
      PERMITIR_ARMAZENAMENTO_LOCAL: 'true',
      ADMIN_DOIS_FACTORES: 'false',
      CLOUDINARY_URL: '',
      CLOUDINARY_CLOUD_NAME: '',
      SMTP_HOST: '',
    },
  },
});
