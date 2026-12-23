-- Parties de Pokémon (Dualocke / Soul Link / Nuzlocke cooperativo)
-- AlterEnum
ALTER TYPE "Game" ADD VALUE 'POKEMON';

-- AlterTable
ALTER TABLE "Party" ADD COLUMN     "pokemonGame" TEXT,
ADD COLUMN     "pokemonMode" TEXT;
