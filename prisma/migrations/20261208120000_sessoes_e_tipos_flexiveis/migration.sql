-- AlterTable
ALTER TABLE "TipoIngresso" ADD COLUMN "descricao" TEXT,
ADD COLUMN "limiteCompra" INTEGER NOT NULL DEFAULT 10;

-- CreateTable
CREATE TABLE "SessaoEvento" (
    "id" TEXT NOT NULL,
    "eventoId" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "horaInicio" TEXT NOT NULL,
    "horaFim" TEXT NOT NULL,
    "local" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SessaoEvento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SessaoEvento_eventoId_data_idx" ON "SessaoEvento"("eventoId", "data");

-- AddForeignKey
ALTER TABLE "SessaoEvento" ADD CONSTRAINT "SessaoEvento_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Dados existentes: uma sessão por dia, com o horário e o local do evento.
-- «09h00 - 17h00» -> 09:00 / 17:00; «07h00» (sem fim) -> fim = início.
INSERT INTO "SessaoEvento" ("id", "eventoId", "data", "horaInicio", "horaFim", "local", "ordem")
SELECT
  md5(e."id" || d::text || random()::text),
  e."id",
  d::date,
  replace(split_part(e."horario", ' - ', 1), 'h', ':'),
  replace(CASE WHEN position(' - ' in e."horario") > 0 THEN split_part(e."horario", ' - ', 2) ELSE split_part(e."horario", ' - ', 1) END, 'h', ':'),
  e."local",
  (d::date - e."dataInicio")
FROM "Evento" e,
     LATERAL generate_series(e."dataInicio"::timestamp, COALESCE(e."dataFim", e."dataInicio")::timestamp, interval '1 day') AS d;
