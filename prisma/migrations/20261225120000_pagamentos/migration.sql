ALTER TABLE "Utilizador" ADD COLUMN "identidadeVerificadaEm" TIMESTAMP(3);
ALTER TABLE "Pagamento" ADD COLUMN "reembolsoPedidoEm" TIMESTAMP(3), ADD COLUMN "reembolsadoEm" TIMESTAMP(3);
ALTER TABLE "PagamentoPublicidade" ADD COLUMN "reembolsoPedidoEm" TIMESTAMP(3), ADD COLUMN "reembolsadoEm" TIMESTAMP(3);
ALTER TABLE "ItemPedido" ADD COLUMN "comissaoPercentagem" INTEGER NOT NULL DEFAULT 0, ADD COLUMN "repasseId" TEXT;

CREATE TABLE "Repasse" (
    "id" TEXT NOT NULL,
    "eventoId" TEXT NOT NULL,
    "organizadorId" TEXT NOT NULL,
    "bruto" INTEGER NOT NULL,
    "comissao" INTEGER NOT NULL,
    "liquido" INTEGER NOT NULL,
    "iban" TEXT NOT NULL,
    "comprovativo" TEXT NOT NULL,
    "pagoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Repasse_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Repasse_eventoId_idx" ON "Repasse"("eventoId");
CREATE INDEX "Repasse_organizadorId_idx" ON "Repasse"("organizadorId");
CREATE INDEX "ItemPedido_repasseId_idx" ON "ItemPedido"("repasseId");
ALTER TABLE "Repasse" ADD CONSTRAINT "Repasse_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Repasse" ADD CONSTRAINT "Repasse_organizadorId_fkey" FOREIGN KEY ("organizadorId") REFERENCES "Utilizador"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ItemPedido" ADD CONSTRAINT "ItemPedido_repasseId_fkey" FOREIGN KEY ("repasseId") REFERENCES "Repasse"("id") ON DELETE SET NULL ON UPDATE CASCADE;
