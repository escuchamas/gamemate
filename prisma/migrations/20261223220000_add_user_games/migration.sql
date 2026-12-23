-- AlterTable
ALTER TABLE "GamerProfile" ADD COLUMN     "goal" TEXT,
ADD COLUMN     "overallLevel" INTEGER,
ADD COLUMN     "voicePref" TEXT;

-- CreateTable
CREATE TABLE "CatalogGame" (
    "id" TEXT NOT NULL,
    "igdbId" INTEGER NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "coverImageId" VARCHAR(40),
    "year" INTEGER,
    "genres" TEXT[],
    "syncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CatalogGame_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserGame" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserGame_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CatalogGame_igdbId_key" ON "CatalogGame"("igdbId");

-- CreateIndex
CREATE INDEX "UserGame_gameId_idx" ON "UserGame"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "UserGame_userId_gameId_key" ON "UserGame"("userId", "gameId");

-- AddForeignKey
ALTER TABLE "UserGame" ADD CONSTRAINT "UserGame_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserGame" ADD CONSTRAINT "UserGame_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "CatalogGame"("id") ON DELETE CASCADE ON UPDATE CASCADE;

