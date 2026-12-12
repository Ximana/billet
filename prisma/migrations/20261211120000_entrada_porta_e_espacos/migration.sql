-- «Comprar na porta» (vendas presenciais) e «Lugares para evento» (espaços).

ALTER TYPE "OrigemIngresso" ADD VALUE 'PORTA';
CREATE TYPE "EstadoEspaco" AS ENUM ('PENDENTE', 'PUBLICADO', 'RECUSADO', 'ARQUIVADO');

ALTER TABLE "Pedido"
    ADD COLUMN "porta" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "emailComprador" TEXT,
    ADD COLUMN "contactoComprador" TEXT;

CREATE TABLE "Espaco" (
    "id" TEXT NOT NULL,
    "donoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "provincia" TEXT NOT NULL,
    "cidade" TEXT NOT NULL,
    "endereco" TEXT NOT NULL,
    "capacidade" INTEGER NOT NULL,
    "preco" INTEGER,
    "comodidades" TEXT[],
    "imagens" TEXT[],
    "contacto" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "estado" "EstadoEspaco" NOT NULL DEFAULT 'PENDENTE',
    "motivoRecusa" TEXT,
    "arquivadoDe" "EstadoEspaco",
    "textoPesquisa" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Espaco_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Espaco_estado_provincia_idx" ON "Espaco"("estado", "provincia");
CREATE INDEX "Espaco_donoId_idx" ON "Espaco"("donoId");

ALTER TABLE "Espaco" ADD CONSTRAINT "Espaco_donoId_fkey" FOREIGN KEY ("donoId") REFERENCES "Utilizador"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
