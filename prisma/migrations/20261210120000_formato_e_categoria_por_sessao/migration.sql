-- Cada sessão passa a ter o seu próprio formato e a sua própria categoria.
-- Evento.formato / Evento.categoriaId continuam a existir como RESUMO (ver schema.prisma).

-- AlterTable (colunas nulas até preencher as sessões já existentes)
ALTER TABLE "SessaoEvento" ADD COLUMN "formato" "Formato",
ADD COLUMN "categoriaId" TEXT;

-- Dados existentes: cada sessão herda o formato e a categoria do seu evento.
UPDATE "SessaoEvento" s
SET "formato" = e."formato", "categoriaId" = e."categoriaId"
FROM "Evento" e
WHERE e."id" = s."eventoId";

ALTER TABLE "SessaoEvento" ALTER COLUMN "formato" SET NOT NULL,
ALTER COLUMN "categoriaId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "SessaoEvento_categoriaId_idx" ON "SessaoEvento"("categoriaId");

-- AddForeignKey
ALTER TABLE "SessaoEvento" ADD CONSTRAINT "SessaoEvento_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
