-- CreateEnum
CREATE TYPE "FanGameStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "FanGame" (
    "id" TEXT NOT NULL,
    "slug" VARCHAR(90) NOT NULL,
    "title" VARCHAR(80) NOT NULL,
    "tagline" VARCHAR(140) NOT NULL,
    "description" VARCHAR(5000) NOT NULL,
    "kind" VARCHAR(20) NOT NULL,
    "basedOn" VARCHAR(60),
    "genre" VARCHAR(30) NOT NULL,
    "engine" VARCHAR(40),
    "devStatus" VARCHAR(20) NOT NULL,
    "platforms" TEXT[],
    "languages" TEXT[],
    "multiplayer" BOOLEAN NOT NULL DEFAULT false,
    "lookingFor" TEXT[],
    "coverUrl" VARCHAR(400) NOT NULL,
    "screenshots" TEXT[],
    "trailerYoutubeId" VARCHAR(20),
    "itchUrl" VARCHAR(300),
    "gamejoltUrl" VARCHAR(300),
    "steamUrl" VARCHAR(300),
    "websiteUrl" VARCHAR(300),
    "discordUrl" VARCHAR(300),
    "status" "FanGameStatus" NOT NULL DEFAULT 'PENDING',
    "reviewNote" VARCHAR(500),
    "approvedAt" TIMESTAMP(3),
    "totalVotes" INTEGER NOT NULL DEFAULT 0,
    "creatorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FanGame_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FanGameVote" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FanGameVote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FanGame_slug_key" ON "FanGame"("slug");

-- CreateIndex
CREATE INDEX "FanGame_status_totalVotes_idx" ON "FanGame"("status", "totalVotes");

-- CreateIndex
CREATE UNIQUE INDEX "FanGameVote_gameId_userId_date_key" ON "FanGameVote"("gameId", "userId", "date");

-- AddForeignKey
ALTER TABLE "FanGame" ADD CONSTRAINT "FanGame_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FanGameVote" ADD CONSTRAINT "FanGameVote_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "FanGame"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FanGameVote" ADD CONSTRAINT "FanGameVote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

