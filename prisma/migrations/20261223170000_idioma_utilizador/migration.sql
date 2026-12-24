-- Idioma preferido do utilizador (emails)
ALTER TABLE "Utilizador" ADD COLUMN "idioma" TEXT NOT NULL DEFAULT 'pt-AO';
