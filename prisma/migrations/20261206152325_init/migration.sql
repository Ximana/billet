-- CreateEnum
CREATE TYPE "Papel" AS ENUM ('UTILIZADOR', 'ADMIN');

-- CreateEnum
CREATE TYPE "Formato" AS ENUM ('PRESENCIAL', 'ONLINE', 'HIBRIDO');

-- CreateEnum
CREATE TYPE "EstadoEvento" AS ENUM ('PENDENTE', 'PUBLICADO', 'RECUSADO', 'ARQUIVADO');

-- CreateEnum
CREATE TYPE "EstadoPedido" AS ENUM ('PENDENTE', 'PAGO', 'EXPIRADO', 'CANCELADO', 'REEMBOLSAR', 'REEMBOLSADO');

-- CreateEnum
CREATE TYPE "MetodoPagamento" AS ENUM ('MULTICAIXA_EXPRESS', 'REFERENCIA');

-- CreateEnum
CREATE TYPE "EstadoPagamento" AS ENUM ('PENDENTE', 'CONFIRMADO', 'FALHADO', 'EXPIRADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "OrigemIngresso" AS ENUM ('COMPRA', 'OFERTA');

-- CreateEnum
CREATE TYPE "EstadoEmail" AS ENUM ('PENDENTE', 'A_ENVIAR', 'ENVIADO', 'FALHADO');

-- CreateTable
CREATE TABLE "Utilizador" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "contacto" TEXT,
    "palavraPasseHash" TEXT NOT NULL,
    "papel" "Papel" NOT NULL DEFAULT 'UTILIZADOR',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sessoesDesde" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "emailVerificadoEm" TIMESTAMP(3),

    CONSTRAINT "Utilizador_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Categoria" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "gradiente" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Categoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Evento" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "local" TEXT NOT NULL,
    "formato" "Formato" NOT NULL,
    "dataInicio" DATE NOT NULL,
    "dataFim" DATE,
    "horario" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "palavrasChave" TEXT[],
    "textoPesquisa" TEXT NOT NULL,
    "gradiente" TEXT NOT NULL,
    "imagemPrincipal" TEXT,
    "galeria" TEXT[],
    "nomeOrganizador" TEXT NOT NULL,
    "emailOrganizador" TEXT NOT NULL,
    "contactoOrganizador" TEXT NOT NULL,
    "iban" TEXT NOT NULL,
    "estado" "EstadoEvento" NOT NULL DEFAULT 'PENDENTE',
    "motivoRecusa" TEXT,
    "vendasEncerradas" BOOLEAN NOT NULL DEFAULT false,
    "destaque" BOOLEAN NOT NULL DEFAULT false,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "categoriaId" TEXT NOT NULL,
    "donoId" TEXT NOT NULL,

    CONSTRAINT "Evento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TipoIngresso" (
    "id" TEXT NOT NULL,
    "eventoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "preco" INTEGER NOT NULL,
    "lugares" INTEGER NOT NULL,
    "vendidos" INTEGER NOT NULL DEFAULT 0,
    "oferecidos" INTEGER NOT NULL DEFAULT 0,
    "reservados" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "TipoIngresso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pedido" (
    "id" TEXT NOT NULL,
    "utilizadorId" TEXT NOT NULL,
    "estado" "EstadoPedido" NOT NULL DEFAULT 'PENDENTE',
    "total" INTEGER NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItemPedido" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "tipoIngressoId" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "precoUnitario" INTEGER NOT NULL,

    CONSTRAINT "ItemPedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pagamento" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "metodo" "MetodoPagamento" NOT NULL,
    "estado" "EstadoPagamento" NOT NULL DEFAULT 'PENDENTE',
    "montante" INTEGER NOT NULL,
    "telemovel" TEXT,
    "entidade" TEXT,
    "referencia" TEXT,
    "referenciaExterna" TEXT,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "confirmadoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Pagamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ingresso" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "eventoId" TEXT NOT NULL,
    "tipoIngressoId" TEXT NOT NULL,
    "utilizadorId" TEXT,
    "emailDestinatario" TEXT,
    "pedidoId" TEXT,
    "origem" "OrigemIngresso" NOT NULL DEFAULT 'COMPRA',
    "usadoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Ingresso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RedefinicaoPalavraPasse" (
    "id" TEXT NOT NULL,
    "utilizadorId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "usadoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RedefinicaoPalavraPasse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Email" (
    "id" TEXT NOT NULL,
    "para" TEXT NOT NULL,
    "assunto" TEXT NOT NULL,
    "html" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "anexos" JSONB,
    "estado" "EstadoEmail" NOT NULL DEFAULT 'PENDENTE',
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    "erro" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEm" TIMESTAMP(3) NOT NULL,
    "enviadoEm" TIMESTAMP(3),

    CONSTRAINT "Email_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificacaoEmail" (
    "id" TEXT NOT NULL,
    "utilizadorId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "usadoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VerificacaoEmail_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Utilizador_email_key" ON "Utilizador"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Categoria_slug_key" ON "Categoria"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Evento_slug_key" ON "Evento"("slug");

-- CreateIndex
CREATE INDEX "Evento_estado_dataInicio_idx" ON "Evento"("estado", "dataInicio");

-- CreateIndex
CREATE INDEX "Evento_estado_categoriaId_dataInicio_idx" ON "Evento"("estado", "categoriaId", "dataInicio");

-- CreateIndex
CREATE INDEX "Evento_estado_destaque_dataInicio_idx" ON "Evento"("estado", "destaque", "dataInicio");

-- CreateIndex
CREATE INDEX "Evento_categoriaId_idx" ON "Evento"("categoriaId");

-- CreateIndex
CREATE INDEX "Evento_donoId_idx" ON "Evento"("donoId");

-- CreateIndex
CREATE UNIQUE INDEX "TipoIngresso_eventoId_nome_key" ON "TipoIngresso"("eventoId", "nome");

-- CreateIndex
CREATE INDEX "Pedido_estado_expiraEm_idx" ON "Pedido"("estado", "expiraEm");

-- CreateIndex
CREATE INDEX "Pedido_utilizadorId_idx" ON "Pedido"("utilizadorId");

-- CreateIndex
CREATE INDEX "ItemPedido_pedidoId_idx" ON "ItemPedido"("pedidoId");

-- CreateIndex
CREATE INDEX "ItemPedido_tipoIngressoId_idx" ON "ItemPedido"("tipoIngressoId");

-- CreateIndex
CREATE UNIQUE INDEX "Pagamento_referenciaExterna_key" ON "Pagamento"("referenciaExterna");

-- CreateIndex
CREATE INDEX "Pagamento_pedidoId_idx" ON "Pagamento"("pedidoId");

-- CreateIndex
CREATE UNIQUE INDEX "Ingresso_codigo_key" ON "Ingresso"("codigo");

-- CreateIndex
CREATE INDEX "Ingresso_utilizadorId_criadoEm_idx" ON "Ingresso"("utilizadorId", "criadoEm");

-- CreateIndex
CREATE INDEX "Ingresso_emailDestinatario_idx" ON "Ingresso"("emailDestinatario");

-- CreateIndex
CREATE INDEX "Ingresso_eventoId_idx" ON "Ingresso"("eventoId");

-- CreateIndex
CREATE INDEX "Ingresso_pedidoId_idx" ON "Ingresso"("pedidoId");

-- CreateIndex
CREATE UNIQUE INDEX "RedefinicaoPalavraPasse_tokenHash_key" ON "RedefinicaoPalavraPasse"("tokenHash");

-- CreateIndex
CREATE INDEX "Email_estado_criadoEm_idx" ON "Email"("estado", "criadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "VerificacaoEmail_tokenHash_key" ON "VerificacaoEmail"("tokenHash");

-- AddForeignKey
ALTER TABLE "Evento" ADD CONSTRAINT "Evento_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evento" ADD CONSTRAINT "Evento_donoId_fkey" FOREIGN KEY ("donoId") REFERENCES "Utilizador"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TipoIngresso" ADD CONSTRAINT "TipoIngresso_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_utilizadorId_fkey" FOREIGN KEY ("utilizadorId") REFERENCES "Utilizador"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemPedido" ADD CONSTRAINT "ItemPedido_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemPedido" ADD CONSTRAINT "ItemPedido_tipoIngressoId_fkey" FOREIGN KEY ("tipoIngressoId") REFERENCES "TipoIngresso"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pagamento" ADD CONSTRAINT "Pagamento_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ingresso" ADD CONSTRAINT "Ingresso_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ingresso" ADD CONSTRAINT "Ingresso_tipoIngressoId_fkey" FOREIGN KEY ("tipoIngressoId") REFERENCES "TipoIngresso"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ingresso" ADD CONSTRAINT "Ingresso_utilizadorId_fkey" FOREIGN KEY ("utilizadorId") REFERENCES "Utilizador"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ingresso" ADD CONSTRAINT "Ingresso_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RedefinicaoPalavraPasse" ADD CONSTRAINT "RedefinicaoPalavraPasse_utilizadorId_fkey" FOREIGN KEY ("utilizadorId") REFERENCES "Utilizador"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificacaoEmail" ADD CONSTRAINT "VerificacaoEmail_utilizadorId_fkey" FOREIGN KEY ("utilizadorId") REFERENCES "Utilizador"("id") ON DELETE CASCADE ON UPDATE CASCADE;
