import os from 'node:os';
import path from 'node:path';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// Lê .env / .env.test. A base de dados de testes é SEMPRE DATABASE_URL_TESTE: nunca a de desenvolvimento.
const env = loadEnv('test', process.cwd(), '');

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve('src'),
      'server-only': path.resolve('testes/ajuda/vazio.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['testes/**/*.test.ts'],
    setupFiles: ['testes/preparar.ts'],
    globalSetup: ['testes/globalSetup.ts'],
    // Os testes de integração partilham uma só base de dados.
    fileParallelism: false,
    testTimeout: 20_000,
    env: {
      DATABASE_URL: env.DATABASE_URL_TESTE ?? 'postgresql://sem-base-de-testes/nenhuma',
      DIRECT_URL: env.DATABASE_URL_TESTE ?? 'postgresql://sem-base-de-testes/nenhuma',
      DATABASE_URL_TESTE: env.DATABASE_URL_TESTE ?? '',
      SESSAO_SEGREDO: 'segredo-de-testes-com-mais-de-32-caracteres!!',
      PAGAMENTOS_FORNECEDOR: 'simulado',
      PAGAMENTOS_SEGREDO_WEBHOOK: 'segredo-webhook-testes',
      APP_URL: 'https://billet.teste',
      // Os testes nunca falam com o Cloudinary: usam o disco (ou um simulador, nos testes unitários).
      CLOUDINARY_URL: '',
      CLOUDINARY_CLOUD_NAME: '',
      ARMAZENAMENTO_DIR: path.join(os.tmpdir(), 'billet-testes'),
    },
  },
});
