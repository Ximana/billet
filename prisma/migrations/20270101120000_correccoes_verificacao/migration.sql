-- Só acrescenta colunas: é seguro aplicar antes de publicar o código novo.
ALTER TABLE "Utilizador" ADD COLUMN "suspensoEm" TIMESTAMP(3);
ALTER TABLE "Evento" ADD COLUMN "ligacaoAcesso" TEXT;
ALTER TABLE "Proposta" ADD COLUMN "publicacaoUrl" TEXT;
ALTER TABLE "Devolucao" ADD COLUMN "dividaOrganizador" INTEGER NOT NULL DEFAULT 0, ADD COLUMN "dividaDescontadaEm" TIMESTAMP(3);
