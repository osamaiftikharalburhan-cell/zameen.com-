-- AlterTable
ALTER TABLE "Agency" ADD COLUMN     "phone" TEXT;

-- AlterTable
ALTER TABLE "Inquiry" ADD COLUMN     "notes" TEXT;

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "link" TEXT;

-- CreateTable
CREATE TABLE "PropertyViewDaily" (
    "propertyId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PropertyViewDaily_pkey" PRIMARY KEY ("propertyId","day")
);

-- CreateIndex
CREATE INDEX "PropertyViewDaily_day_idx" ON "PropertyViewDaily"("day");

-- AddForeignKey
ALTER TABLE "PropertyViewDaily" ADD CONSTRAINT "PropertyViewDaily_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;
