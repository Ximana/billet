-- Favoritos e carrinho guardados na conta.
ALTER TABLE "Utilizador" ADD COLUMN "favoritos" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[], ADD COLUMN "carrinho" JSONB;
