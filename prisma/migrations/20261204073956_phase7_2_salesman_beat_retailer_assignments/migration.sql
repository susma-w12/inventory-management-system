-- AlterTable
ALTER TABLE "Retailer" ADD COLUMN     "assignedAt" TIMESTAMP(3),
ADD COLUMN     "assignedSalesmanId" UUID;

-- CreateTable
CREATE TABLE "SalesmanBeatAssignment" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "salesmanId" UUID NOT NULL,
    "beatId" UUID NOT NULL,
    "assignedById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SalesmanBeatAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SalesmanBeatAssignment_organizationId_salesmanId_idx" ON "SalesmanBeatAssignment"("organizationId", "salesmanId");

-- CreateIndex
CREATE INDEX "SalesmanBeatAssignment_organizationId_beatId_idx" ON "SalesmanBeatAssignment"("organizationId", "beatId");

-- CreateIndex
CREATE UNIQUE INDEX "SalesmanBeatAssignment_salesmanId_beatId_key" ON "SalesmanBeatAssignment"("salesmanId", "beatId");

-- CreateIndex
CREATE INDEX "Retailer_organizationId_assignedSalesmanId_idx" ON "Retailer"("organizationId", "assignedSalesmanId");

-- AddForeignKey
ALTER TABLE "SalesmanBeatAssignment" ADD CONSTRAINT "SalesmanBeatAssignment_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesmanBeatAssignment" ADD CONSTRAINT "SalesmanBeatAssignment_salesmanId_organizationId_fkey" FOREIGN KEY ("salesmanId", "organizationId") REFERENCES "User"("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesmanBeatAssignment" ADD CONSTRAINT "SalesmanBeatAssignment_beatId_organizationId_fkey" FOREIGN KEY ("beatId", "organizationId") REFERENCES "Beat"("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesmanBeatAssignment" ADD CONSTRAINT "SalesmanBeatAssignment_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Retailer" ADD CONSTRAINT "Retailer_assignedSalesmanId_organizationId_fkey" FOREIGN KEY ("assignedSalesmanId", "organizationId") REFERENCES "User"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;
