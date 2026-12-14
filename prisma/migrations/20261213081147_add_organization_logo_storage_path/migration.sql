-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "authorizedContactEmail" TEXT,
ADD COLUMN     "authorizedContactName" TEXT,
ADD COLUMN     "authorizedContactPhone" TEXT,
ADD COLUMN     "country" TEXT DEFAULT 'Nepal',
ADD COLUMN     "logoStoragePath" TEXT,
ADD COLUMN     "registrationNumber" TEXT,
ADD COLUMN     "website" TEXT;

-- AlterTable
ALTER TABLE "OrganizationSettings" ADD COLUMN     "allowedUnitsJson" JSONB,
ADD COLUMN     "dateCalendar" TEXT NOT NULL DEFAULT 'AD',
ADD COLUMN     "dateFormat" TEXT NOT NULL DEFAULT 'YYYY-MM-DD',
ADD COLUMN     "defaultBaseUnit" TEXT NOT NULL DEFAULT 'piece',
ADD COLUMN     "numberFormat" TEXT NOT NULL DEFAULT 'en-NP',
ADD COLUMN     "purchaseOrderPrefix" TEXT NOT NULL DEFAULT 'PO',
ADD COLUMN     "quantityDecimalPrecision" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN     "transferAgingDays" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN     "transferNumberPrefix" TEXT NOT NULL DEFAULT 'TRF';
