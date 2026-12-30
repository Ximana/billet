ALTER TYPE "EstadoEvento" ADD VALUE 'CANCELADO';

ALTER TABLE "Evento" ADD COLUMN "motivoCancelamento" TEXT, ADD COLUMN "alteradoEm" TIMESTAMP(3), ADD COLUMN "alteracaoPendente" JSONB;
ALTER TABLE "Ingresso" ADD COLUMN "anuladoEm" TIMESTAMP(3), ADD COLUMN "anulacaoMotivo" TEXT;
ALTER TABLE "ItemPedido" ADD COLUMN "devolvidos" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Utilizador" ADD COLUMN "eliminadoEm" TIMESTAMP(3);

CREATE TABLE "Devolucao" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "eventoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT,
    "contacto" TEXT,
    "montante" INTEGER NOT NULL,
    "motivo" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reembolsadoEm" TIMESTAMP(3),
    CONSTRAINT "Devolucao_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Devolucao_reembolsadoEm_idx" ON "Devolucao"("reembolsadoEm");
ALTER TABLE "Devolucao" ADD CONSTRAINT "Devolucao_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Devolucao" ADD CONSTRAINT "Devolucao_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "EntradaIngresso" (
    "ingressoId" TEXT NOT NULL,
    "dia" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EntradaIngresso_pkey" PRIMARY KEY ("ingressoId","dia")
);
ALTER TABLE "EntradaIngresso" ADD CONSTRAINT "EntradaIngresso_ingressoId_fkey" FOREIGN KEY ("ingressoId") REFERENCES "Ingresso"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- Entradas já registadas (dia em hora de Luanda).
INSERT INTO "EntradaIngresso" ("ingressoId", "dia", "criadoEm")
SELECT "id", to_char(("usadoEm" AT TIME ZONE 'UTC') AT TIME ZONE 'Africa/Luanda', 'YYYY-MM-DD'), "usadoEm" FROM "Ingresso" WHERE "usadoEm" IS NOT NULL;

CREATE TABLE "RegistoAccao" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "actorEmail" TEXT NOT NULL,
    "accao" TEXT NOT NULL,
    "alvo" TEXT NOT NULL,
    "detalhe" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RegistoAccao_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "RegistoAccao_criadoEm_idx" ON "RegistoAccao"("criadoEm");

CREATE TABLE "AlteracaoEmail" (
    "id" TEXT NOT NULL,
    "utilizadorId" TEXT NOT NULL,
    "novoEmail" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "usadoEm" TIMESTAMP(3),
    CONSTRAINT "AlteracaoEmail_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AlteracaoEmail_tokenHash_key" ON "AlteracaoEmail"("tokenHash");
ALTER TABLE "AlteracaoEmail" ADD CONSTRAINT "AlteracaoEmail_utilizadorId_fkey" FOREIGN KEY ("utilizadorId") REFERENCES "Utilizador"("id") ON DELETE CASCADE ON UPDATE CASCADE;
