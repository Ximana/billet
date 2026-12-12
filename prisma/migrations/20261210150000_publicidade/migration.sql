-- Serviço «Publicitar»: campanhas pagas, influenciadores, negociação de cachê e pagamentos.

CREATE TYPE "PacotePublicidade" AS ENUM ('SITE', 'SITE_REDES', 'PREMIUM');
CREATE TYPE "EstadoCampanha" AS ENUM ('AGUARDA_PAGAMENTO', 'EM_ANALISE', 'ACTIVA', 'RECUSADA');
CREATE TYPE "EstadoInfluenciador" AS ENUM ('PENDENTE', 'APROVADO', 'RECUSADO', 'SUSPENSO');
CREATE TYPE "EstadoProposta" AS ENUM ('ABERTA', 'ACEITE', 'PAGA', 'RECUSADA', 'CANCELADA');
CREATE TYPE "ParteNegociacao" AS ENUM ('PUBLICITADOR', 'INFLUENCIADOR');
CREATE TYPE "TipoPagamentoPublicidade" AS ENUM ('SERVICO', 'CACHE');

CREATE TABLE "Campanha" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "local" TEXT NOT NULL,
    "formato" "Formato" NOT NULL,
    "categoriaId" TEXT NOT NULL,
    "dataInicio" DATE NOT NULL,
    "dataFim" DATE NOT NULL,
    "horario" TEXT NOT NULL,
    "ligacao" TEXT,
    "imagem" TEXT NOT NULL,
    "gradiente" TEXT NOT NULL,
    "nomeOrganizador" TEXT NOT NULL,
    "emailOrganizador" TEXT NOT NULL,
    "contactoOrganizador" TEXT NOT NULL,
    "pacote" "PacotePublicidade" NOT NULL,
    "preco" INTEGER NOT NULL,
    "estado" "EstadoCampanha" NOT NULL DEFAULT 'AGUARDA_PAGAMENTO',
    "motivoRecusa" TEXT,
    "activaDe" TIMESTAMP(3),
    "activaAte" TIMESTAMP(3),
    "redesPublicadas" INTEGER NOT NULL DEFAULT 0,
    "donoId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Campanha_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Influenciador" (
    "id" TEXT NOT NULL,
    "utilizadorId" TEXT NOT NULL,
    "nomeArtistico" TEXT NOT NULL,
    "nicho" TEXT NOT NULL,
    "cidade" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "seguidores" INTEGER NOT NULL,
    "instagram" TEXT,
    "tiktok" TEXT,
    "youtube" TEXT,
    "facebook" TEXT,
    "cacheBase" INTEGER NOT NULL,
    "foto" TEXT,
    "estado" "EstadoInfluenciador" NOT NULL DEFAULT 'PENDENTE',
    "motivoRecusa" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Influenciador_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Proposta" (
    "id" TEXT NOT NULL,
    "campanhaId" TEXT NOT NULL,
    "influenciadorId" TEXT NOT NULL,
    "estado" "EstadoProposta" NOT NULL DEFAULT 'ABERTA',
    "cache" INTEGER NOT NULL,
    "ultimaOfertaPor" "ParteNegociacao" NOT NULL,
    "comissaoPercentagem" INTEGER NOT NULL,
    "repassadoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEm" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Proposta_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MensagemProposta" (
    "id" TEXT NOT NULL,
    "propostaId" TEXT NOT NULL,
    "autor" "ParteNegociacao" NOT NULL,
    "texto" TEXT NOT NULL,
    "valor" INTEGER,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MensagemProposta_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PagamentoPublicidade" (
    "id" TEXT NOT NULL,
    "tipo" "TipoPagamentoPublicidade" NOT NULL,
    "campanhaId" TEXT NOT NULL,
    "propostaId" TEXT,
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
    CONSTRAINT "PagamentoPublicidade_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Campanha_estado_activaAte_idx" ON "Campanha"("estado", "activaAte");
CREATE INDEX "Campanha_donoId_criadoEm_idx" ON "Campanha"("donoId", "criadoEm");
CREATE UNIQUE INDEX "Influenciador_utilizadorId_key" ON "Influenciador"("utilizadorId");
CREATE INDEX "Influenciador_estado_idx" ON "Influenciador"("estado");
CREATE UNIQUE INDEX "Proposta_campanhaId_influenciadorId_key" ON "Proposta"("campanhaId", "influenciadorId");
CREATE INDEX "Proposta_influenciadorId_estado_idx" ON "Proposta"("influenciadorId", "estado");
CREATE INDEX "MensagemProposta_propostaId_criadoEm_idx" ON "MensagemProposta"("propostaId", "criadoEm");
CREATE UNIQUE INDEX "PagamentoPublicidade_referenciaExterna_key" ON "PagamentoPublicidade"("referenciaExterna");
CREATE INDEX "PagamentoPublicidade_campanhaId_idx" ON "PagamentoPublicidade"("campanhaId");
CREATE INDEX "PagamentoPublicidade_propostaId_idx" ON "PagamentoPublicidade"("propostaId");

ALTER TABLE "Campanha" ADD CONSTRAINT "Campanha_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Campanha" ADD CONSTRAINT "Campanha_donoId_fkey" FOREIGN KEY ("donoId") REFERENCES "Utilizador"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Influenciador" ADD CONSTRAINT "Influenciador_utilizadorId_fkey" FOREIGN KEY ("utilizadorId") REFERENCES "Utilizador"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Proposta" ADD CONSTRAINT "Proposta_campanhaId_fkey" FOREIGN KEY ("campanhaId") REFERENCES "Campanha"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Proposta" ADD CONSTRAINT "Proposta_influenciadorId_fkey" FOREIGN KEY ("influenciadorId") REFERENCES "Influenciador"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MensagemProposta" ADD CONSTRAINT "MensagemProposta_propostaId_fkey" FOREIGN KEY ("propostaId") REFERENCES "Proposta"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PagamentoPublicidade" ADD CONSTRAINT "PagamentoPublicidade_campanhaId_fkey" FOREIGN KEY ("campanhaId") REFERENCES "Campanha"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PagamentoPublicidade" ADD CONSTRAINT "PagamentoPublicidade_propostaId_fkey" FOREIGN KEY ("propostaId") REFERENCES "Proposta"("id") ON DELETE CASCADE ON UPDATE CASCADE;
