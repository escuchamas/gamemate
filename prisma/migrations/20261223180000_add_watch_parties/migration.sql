-- Parties para ver series y anime juntos
-- AlterEnum
ALTER TYPE "Game" ADD VALUE 'WATCH';

-- AlterTable
ALTER TABLE "Party" ADD COLUMN     "mediaId" TEXT,
ADD COLUMN     "watchPace" TEXT;

-- CreateTable
CREATE TABLE "MediaTitle" (
    "id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "titleAlt" TEXT,
    "posterUrl" TEXT,
    "year" INTEGER,
    "episodes" INTEGER,
    "seasons" INTEGER,
    "syncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MediaTitle_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MediaTitle_source_externalId_key" ON "MediaTitle"("source", "externalId");

-- AddForeignKey
ALTER TABLE "Party" ADD CONSTRAINT "Party_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "MediaTitle"("id") ON DELETE SET NULL ON UPDATE CASCADE;
