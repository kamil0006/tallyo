-- AlterTable
ALTER TABLE "User" ADD COLUMN     "eventCategories" JSONB;

-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "recurrenceInterval" INTEGER,
ADD COLUMN     "recurrenceType" TEXT,
ADD COLUMN     "recurrenceUnit" TEXT,
ADD COLUMN     "recurrenceUntil" DATE;
