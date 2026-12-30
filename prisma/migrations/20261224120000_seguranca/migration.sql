-- Limitador partilhado, segundo factor e autor das ofertas
ALTER TABLE "Ingresso" ADD COLUMN "oferecidoPorId" TEXT;
CREATE INDEX "Ingresso_oferecidoPorId_criadoEm_idx" ON "Ingresso"("oferecidoPorId", "criadoEm");

CREATE TABLE "Limite" (
    "chave" TEXT NOT NULL,
    "contagem" INTEGER NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Limite_pkey" PRIMARY KEY ("chave")
);
CREATE INDEX "Limite_expiraEm_idx" ON "Limite"("expiraEm");

CREATE TABLE "CodigoAcesso" (
    "utilizadorId" TEXT NOT NULL,
    "codigoHash" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "CodigoAcesso_pkey" PRIMARY KEY ("utilizadorId")
);
ALTER TABLE "CodigoAcesso" ADD CONSTRAINT "CodigoAcesso_utilizadorId_fkey" FOREIGN KEY ("utilizadorId") REFERENCES "Utilizador"("id") ON DELETE CASCADE ON UPDATE CASCADE;
