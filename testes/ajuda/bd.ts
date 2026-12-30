import { bd } from '@/servidor/bd';

if (!process.env.DATABASE_URL_TESTE) {
  throw new Error('Defina DATABASE_URL_TESTE no .env (ver .env.example) e arranque a base de dados de testes: docker compose up -d bd-teste');
}

export { bd };

/** Esvazia todas as tabelas (a ordem não importa: CASCADE). */
export async function limparBd() {
  await bd.$executeRawUnsafe(
    `TRUNCATE TABLE "Email","RedefinicaoPalavraPasse","VerificacaoEmail","Ingresso","Pagamento","ItemPedido","Pedido","TipoIngresso","Evento","Categoria","Utilizador","Limite","CodigoAcesso","Repasse","Devolucao","EntradaIngresso","RegistoAccao","AlteracaoEmail","Sinal" RESTART IDENTITY CASCADE`,
  );
}
