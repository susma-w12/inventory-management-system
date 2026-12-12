-- CreateEnum
CREATE TYPE "UnitType" AS ENUM ('COUNT', 'WEIGHT', 'VOLUME', 'LENGTH');

-- CreateTable
CREATE TABLE "UnitOfMeasurement" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "type" "UnitType" NOT NULL DEFAULT 'COUNT',
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UnitOfMeasurement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UnitOfMeasurement_organizationId_symbol_key" ON "UnitOfMeasurement"("organizationId", "symbol");

-- CreateIndex
CREATE UNIQUE INDEX "UnitOfMeasurement_organizationId_name_key" ON "UnitOfMeasurement"("organizationId", "name");

-- CreateIndex
CREATE INDEX "UnitOfMeasurement_organizationId_isActive_idx" ON "UnitOfMeasurement"("organizationId", "isActive");

-- AddForeignKey
ALTER TABLE "UnitOfMeasurement" ADD CONSTRAINT "UnitOfMeasurement_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
