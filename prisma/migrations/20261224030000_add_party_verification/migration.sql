-- AlterTable
ALTER TABLE "User" ADD COLUMN     "emailDm" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "emailParties" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "PartyMember" ADD COLUMN     "verifiedAt" TIMESTAMP(3);

