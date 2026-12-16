-- DropIndex
DROP INDEX "Property_city_idx";

-- DropIndex
DROP INDEX "Property_price_idx";

-- DropIndex
DROP INDEX "Property_type_idx";

-- DropIndex
DROP INDEX "Property_city_purpose_type_idx";

-- DropIndex
DROP INDEX "Property_status_createdAt_idx";

-- DropIndex
DROP INDEX "Property_ownerId_idx";

-- DropIndex
DROP INDEX "Inquiry_buyerId_idx";

-- CreateIndex
CREATE INDEX "Property_status_purpose_city_type_createdAt_idx" ON "Property"("status", "purpose", "city", "type", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Property_status_createdAt_idx" ON "Property"("status", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Property_status_price_idx" ON "Property"("status", "price");

-- CreateIndex
CREATE INDEX "Property_status_latitude_longitude_idx" ON "Property"("status", "latitude", "longitude");

-- CreateIndex
CREATE INDEX "Property_ownerId_status_idx" ON "Property"("ownerId", "status");

-- CreateIndex
CREATE INDEX "Inquiry_buyerId_createdAt_idx" ON "Inquiry"("buyerId", "createdAt");

