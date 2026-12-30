-- Aceitação dos termos no registo e na compra.
ALTER TABLE "Utilizador" ADD COLUMN "termosVersao" TEXT, ADD COLUMN "termosAceitesEm" TIMESTAMP(3);
ALTER TABLE "Pedido" ADD COLUMN "termosVersao" TEXT, ADD COLUMN "termosAceitesEm" TIMESTAMP(3);
