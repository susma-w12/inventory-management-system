-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "OrganizationType" AS ENUM ('COMPANY', 'DISTRIBUTOR');

-- CreateEnum
CREATE TYPE "OrganizationStatus" AS ENUM ('PENDING', 'ACTIVE', 'SUSPENDED', 'INACTIVE');

-- CreateEnum
CREATE TYPE "DistributorMode" AS ENUM ('COMPANY_SPONSORED', 'INDEPENDENT');

-- CreateEnum
CREATE TYPE "SponsorshipStatus" AS ENUM ('ACTIVE', 'UPGRADED', 'TERMINATED');

-- CreateEnum
CREATE TYPE "ApplicationType" AS ENUM ('COMPANY_REGISTRATION', 'INDEPENDENT_DISTRIBUTOR', 'DISTRIBUTOR_UPGRADE');

-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'INFO_REQUESTED', 'APPROVED', 'REJECTED', 'ACTIVATED');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('PLATFORM_ADMIN', 'COMPANY_ADMIN', 'COMPANY_EMPLOYEE', 'DISTRIBUTOR_ADMIN', 'DISTRIBUTOR_EMPLOYEE', 'SALESMAN');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('PENDING_ACTIVATION', 'ACTIVE', 'DISABLED');

-- CreateEnum
CREATE TYPE "InvitationType" AS ENUM ('EMPLOYEE', 'SALESMAN', 'SPONSORED_DISTRIBUTOR');

-- CreateEnum
CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "ConnectionStatus" AS ENUM ('PENDING', 'ACTIVE', 'SUSPENDED', 'TERMINATED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ConnectionInitiator" AS ENUM ('COMPANY', 'DISTRIBUTOR');

-- CreateEnum
CREATE TYPE "RecordStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "ProductStatus" AS ENUM ('DRAFT', 'ACTIVE', 'DISCONTINUED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "VariantStatus" AS ENUM ('ACTIVE', 'DISCONTINUED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "WarehouseType" AS ENUM ('CENTRAL_WAREHOUSE', 'DEPOT', 'DISTRIBUTOR_GODOWN', 'IN_TRANSIT');

-- CreateEnum
CREATE TYPE "StockMovementType" AS ENUM ('OPENING_BALANCE', 'PURCHASE_RECEIPT', 'DISPATCH_OUT', 'DISPATCH_IN_TRANSIT', 'GOODS_RECEIPT', 'STOCK_TRANSFER_OUT', 'STOCK_TRANSFER_IN', 'INVOICE_SALE', 'SALES_RETURN', 'DAMAGE_WRITE_OFF', 'ADJUSTMENT_ADD', 'ADJUSTMENT_REMOVE', 'REVERSAL');

-- CreateEnum
CREATE TYPE "AdjustmentStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AdjustmentDirection" AS ENUM ('ADD', 'REMOVE');

-- CreateEnum
CREATE TYPE "PurchaseOrderStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'PARTLY_DISPATCHED', 'DISPATCHED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "DispatchStatus" AS ENUM ('IN_TRANSIT', 'PARTIALLY_RECEIVED', 'COMPLETED', 'COMPLETED_WITH_DISCREPANCY', 'CANCELLED');

-- CreateEnum
CREATE TYPE "GoodsReceiptStatus" AS ENUM ('COMPLETED', 'COMPLETED_WITH_DISCREPANCY');

-- CreateEnum
CREATE TYPE "DiscrepancyReason" AS ENUM ('SHORT_RECEIVED', 'DAMAGED_IN_TRANSIT', 'MISSING', 'WRONG_ITEM', 'PACKAGING_LEAKAGE');

-- CreateEnum
CREATE TYPE "StockTransferStatus" AS ENUM ('PENDING', 'IN_TRANSIT', 'COMPLETED', 'COMPLETED_WITH_DISCREPANCY', 'CANCELLED');

-- CreateEnum
CREATE TYPE "SalesmanActivityStatus" AS ENUM ('ACTIVE', 'IDLE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "RetailerOrderStatus" AS ENUM ('NEW', 'PARTLY_INVOICED', 'INVOICED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('DRAFT', 'CONFIRMED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('APPLICATION_STATUS', 'INVITATION', 'CONNECTION_REQUEST', 'ORDER_STATUS', 'DISPATCH_ALERT', 'GOODS_RECEIPT_DISCREPANCY', 'LOW_STOCK', 'EXPIRY_ALERT', 'SYSTEM');

-- CreateTable
CREATE TABLE "Organization" (
    "id" UUID NOT NULL,
    "type" "OrganizationType" NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "legalName" TEXT,
    "panVat" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "city" TEXT,
    "territory" TEXT,
    "status" "OrganizationStatus" NOT NULL DEFAULT 'ACTIVE',
    "distributorMode" "DistributorMode",
    "upgradedToIndependentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrganizationSettings" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NPR',
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Kathmandu',
    "panVat" TEXT,
    "fiscalYearStartMonth" INTEGER NOT NULL DEFAULT 4,
    "lowStockThresholdCases" INTEGER NOT NULL DEFAULT 10,
    "expiryWarningDays" INTEGER NOT NULL DEFAULT 90,
    "expiryCriticalDays" INTEGER NOT NULL DEFAULT 30,
    "allowNegativeStock" BOOLEAN NOT NULL DEFAULT false,
    "autoApprovePrimaryOrders" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrganizationSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrganizationApplication" (
    "id" UUID NOT NULL,
    "applicationType" "ApplicationType" NOT NULL,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'SUBMITTED',
    "applicantName" TEXT NOT NULL,
    "applicantEmail" TEXT NOT NULL,
    "applicantPhone" TEXT NOT NULL,
    "organizationName" TEXT NOT NULL,
    "panVat" TEXT,
    "address" TEXT,
    "city" TEXT,
    "territory" TEXT,
    "documentsJson" JSONB,
    "reviewNotes" TEXT,
    "rejectionReason" TEXT,
    "infoRequestedMessage" TEXT,
    "reviewedById" UUID,
    "reviewedAt" TIMESTAMP(3),
    "createdOrganizationId" UUID,
    "targetOrganizationId" UUID,
    "activationTokenHash" TEXT,
    "activationExpiresAt" TIMESTAMP(3),
    "activatedAt" TIMESTAMP(3),
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrganizationApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "organizationId" UUID,
    "role" "UserRole" NOT NULL,
    "status" "UserStatus" NOT NULL DEFAULT 'PENDING_ACTIVATION',
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "employeeCode" TEXT,
    "emailVerifiedAt" TIMESTAMP(3),
    "lastLoginAt" TIMESTAMP(3),
    "lastActiveAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserWarehouseScope" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "warehouseId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserWarehouseScope_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserInvitation" (
    "id" UUID NOT NULL,
    "invitationType" "InvitationType" NOT NULL,
    "organizationId" UUID NOT NULL,
    "targetOrganizationId" UUID,
    "email" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "phone" TEXT,
    "role" "UserRole" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "invitedById" UUID NOT NULL,
    "createdUserId" UUID,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserInvitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyDistributorConnection" (
    "id" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "distributorId" UUID NOT NULL,
    "status" "ConnectionStatus" NOT NULL DEFAULT 'PENDING',
    "initiatedBy" "ConnectionInitiator" NOT NULL,
    "requestedByUserId" UUID NOT NULL,
    "approvedByUserId" UUID,
    "distributorCodeForCompany" TEXT,
    "isSponsored" BOOLEAN NOT NULL DEFAULT false,
    "allowCompanyViewOwnProductStock" BOOLEAN NOT NULL DEFAULT false,
    "allowCompanyViewAggregatedSecondary" BOOLEAN NOT NULL DEFAULT true,
    "allowPrimaryOrdering" BOOLEAN NOT NULL DEFAULT true,
    "allowDirectDispatch" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "connectedAt" TIMESTAMP(3),
    "terminatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyDistributorConnection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DistributorSponsorship" (
    "id" UUID NOT NULL,
    "distributorId" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "connectionId" UUID,
    "upgradeApplicationId" UUID,
    "status" "SponsorshipStatus" NOT NULL DEFAULT 'ACTIVE',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "upgradedToIndependentAt" TIMESTAMP(3),
    "endedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DistributorSponsorship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Supplier" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "linkedCompanyId" UUID,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "panVat" TEXT,
    "contactPerson" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "categoryId" UUID,
    "supplierId" UUID,
    "sourceProductId" UUID,
    "name" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "tracksBatch" BOOLEAN NOT NULL DEFAULT true,
    "tracksExpiry" BOOLEAN NOT NULL DEFAULT true,
    "status" "ProductStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductVariant" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "sourceVariantId" UUID,
    "skuCode" TEXT NOT NULL,
    "variantName" TEXT NOT NULL,
    "sizeValue" DECIMAL(10,3),
    "sizeUnit" TEXT,
    "barcode" TEXT,
    "baseUnit" TEXT NOT NULL DEFAULT 'piece',
    "shelfLifeDays" INTEGER,
    "mrp" DECIMAL(12,2),
    "tradePrice" DECIMAL(12,2),
    "taxCode" TEXT,
    "status" "VariantStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VariantUnit" (
    "id" UUID NOT NULL,
    "variantId" UUID NOT NULL,
    "unitName" TEXT NOT NULL,
    "factorToBase" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VariantUnit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductShare" (
    "id" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "distributorId" UUID NOT NULL,
    "connectionId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "variantId" UUID,
    "agreedTradePrice" DECIMAL(12,2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sharedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductShare_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DistributorProductLink" (
    "id" UUID NOT NULL,
    "distributorId" UUID NOT NULL,
    "distributorVariantId" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "companyVariantId" UUID NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DistributorProductLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Batch" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "variantId" UUID NOT NULL,
    "batchCode" TEXT NOT NULL,
    "mfgDate" DATE NOT NULL,
    "expiryDate" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Batch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Warehouse" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "WarehouseType" NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT,
    "capacityCases" INTEGER,
    "supervisorName" TEXT,
    "supervisorContact" TEXT,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Warehouse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventoryBalance" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "warehouseId" UUID NOT NULL,
    "variantId" UUID NOT NULL,
    "batchId" UUID,
    "quantityBase" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "reservedBase" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "reorderLevelCases" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InventoryBalance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockMovement" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "variantId" UUID NOT NULL,
    "batchId" UUID,
    "fromWarehouseId" UUID,
    "toWarehouseId" UUID,
    "movementType" "StockMovementType" NOT NULL,
    "quantityBase" DECIMAL(14,4) NOT NULL,
    "movementDate" DATE NOT NULL,
    "referenceNo" TEXT,
    "reasonCode" TEXT,
    "notes" TEXT,
    "purchaseOrderId" UUID,
    "dispatchId" UUID,
    "goodsReceiptId" UUID,
    "stockTransferId" UUID,
    "invoiceId" UUID,
    "invoiceLineId" UUID,
    "adjustmentRequestId" UUID,
    "reversesMovementId" UUID,
    "idempotencyKey" TEXT,
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockCount" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "warehouseId" UUID NOT NULL,
    "variantId" UUID NOT NULL,
    "batchId" UUID,
    "asOfDate" DATE NOT NULL,
    "countedQuantityBase" DECIMAL(14,4) NOT NULL,
    "systemQuantityBase" DECIMAL(14,4) NOT NULL,
    "varianceBase" DECIMAL(14,4) NOT NULL,
    "notes" TEXT,
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockCount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockAdjustmentRequest" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "warehouseId" UUID NOT NULL,
    "variantId" UUID NOT NULL,
    "batchId" UUID,
    "direction" "AdjustmentDirection" NOT NULL,
    "quantityBase" DECIMAL(14,4) NOT NULL,
    "reasonCode" TEXT NOT NULL,
    "notes" TEXT,
    "status" "AdjustmentStatus" NOT NULL DEFAULT 'PENDING',
    "requestedById" UUID NOT NULL,
    "decidedById" UUID,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockAdjustmentRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseOrder" (
    "id" UUID NOT NULL,
    "poNumber" TEXT NOT NULL,
    "buyerOrganizationId" UUID NOT NULL,
    "sellerOrganizationId" UUID,
    "externalSupplierId" UUID,
    "connectionId" UUID,
    "destinationWarehouseId" UUID,
    "status" "PurchaseOrderStatus" NOT NULL DEFAULT 'SUBMITTED',
    "requestedDate" DATE NOT NULL,
    "expectedDate" DATE,
    "rejectionReason" TEXT,
    "notes" TEXT,
    "totalAmountNpr" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "createdById" UUID NOT NULL,
    "approvedById" UUID,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PurchaseOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseOrderLine" (
    "id" UUID NOT NULL,
    "purchaseOrderId" UUID NOT NULL,
    "buyerOrganizationId" UUID NOT NULL,
    "variantOrganizationId" UUID NOT NULL,
    "variantId" UUID NOT NULL,
    "orderedCases" DECIMAL(12,2) NOT NULL,
    "orderedBaseQty" DECIMAL(14,4) NOT NULL,
    "dispatchedBaseQty" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "receivedBaseQty" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "unitTradePriceNpr" DECIMAL(12,2) NOT NULL,
    "lineTotalNpr" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "PurchaseOrderLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Dispatch" (
    "id" UUID NOT NULL,
    "challanNumber" TEXT NOT NULL,
    "senderOrganizationId" UUID NOT NULL,
    "receiverOrganizationId" UUID NOT NULL,
    "connectionId" UUID,
    "purchaseOrderId" UUID,
    "fromWarehouseId" UUID NOT NULL,
    "toWarehouseId" UUID NOT NULL,
    "inTransitWarehouseId" UUID,
    "status" "DispatchStatus" NOT NULL DEFAULT 'IN_TRANSIT',
    "dispatchDate" DATE NOT NULL,
    "dispatchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "vehicleNo" TEXT,
    "driverName" TEXT,
    "driverPhone" TEXT,
    "notes" TEXT,
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Dispatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DispatchLine" (
    "id" UUID NOT NULL,
    "dispatchId" UUID NOT NULL,
    "senderOrganizationId" UUID NOT NULL,
    "purchaseOrderId" UUID,
    "purchaseOrderLineId" UUID,
    "variantId" UUID NOT NULL,
    "batchId" UUID,
    "dispatchedCases" DECIMAL(12,2) NOT NULL,
    "dispatchedBaseQty" DECIMAL(14,4) NOT NULL,
    "receivedBaseQty" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "discrepancyBaseQty" DECIMAL(14,4) NOT NULL DEFAULT 0,

    CONSTRAINT "DispatchLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GoodsReceipt" (
    "id" UUID NOT NULL,
    "grnNumber" TEXT NOT NULL,
    "receiverOrganizationId" UUID NOT NULL,
    "dispatchId" UUID,
    "purchaseOrderId" UUID,
    "warehouseId" UUID NOT NULL,
    "status" "GoodsReceiptStatus" NOT NULL DEFAULT 'COMPLETED',
    "receivedDate" DATE NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "vehicleNo" TEXT,
    "driverName" TEXT,
    "notes" TEXT,
    "receivedById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GoodsReceipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GoodsReceiptLine" (
    "id" UUID NOT NULL,
    "goodsReceiptId" UUID NOT NULL,
    "receiverOrganizationId" UUID NOT NULL,
    "dispatchLineId" UUID,
    "senderOrganizationId" UUID,
    "companyVariantId" UUID,
    "distributorProductLinkId" UUID,
    "variantId" UUID NOT NULL,
    "batchId" UUID,
    "expectedBaseQty" DECIMAL(14,4) NOT NULL,
    "receivedBaseQty" DECIMAL(14,4) NOT NULL,
    "discrepancyBaseQty" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "discrepancyReason" "DiscrepancyReason",
    "discrepancyNotes" TEXT,

    CONSTRAINT "GoodsReceiptLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockTransfer" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "transferNumber" TEXT NOT NULL,
    "fromWarehouseId" UUID NOT NULL,
    "toWarehouseId" UUID NOT NULL,
    "status" "StockTransferStatus" NOT NULL DEFAULT 'PENDING',
    "transferDate" DATE NOT NULL,
    "completedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockTransfer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockTransferLine" (
    "id" UUID NOT NULL,
    "stockTransferId" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "variantId" UUID NOT NULL,
    "batchId" UUID,
    "sentBaseQty" DECIMAL(14,4) NOT NULL,
    "receivedBaseQty" DECIMAL(14,4),

    CONSTRAINT "StockTransferLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Beat" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "area" TEXT,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Beat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesmanProfile" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "salesmanCode" TEXT NOT NULL,
    "dateJoined" DATE NOT NULL,
    "assignedBeatId" UUID,
    "activityStatus" "SalesmanActivityStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SalesmanProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Retailer" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "beatId" UUID,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "proprietorName" TEXT,
    "phone" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "landmark" TEXT,
    "panVat" TEXT,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Retailer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RetailerOrder" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "retailerId" UUID NOT NULL,
    "salesmanId" UUID NOT NULL,
    "beatId" UUID,
    "orderDate" DATE NOT NULL,
    "status" "RetailerOrderStatus" NOT NULL DEFAULT 'NEW',
    "totalCases" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "estimatedAmountNpr" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RetailerOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RetailerOrderLine" (
    "id" UUID NOT NULL,
    "retailerOrderId" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "variantId" UUID NOT NULL,
    "orderedCases" DECIMAL(12,2) NOT NULL,
    "orderedBaseQty" DECIMAL(14,4) NOT NULL,
    "invoicedBaseQty" DECIMAL(14,4) NOT NULL DEFAULT 0,
    "unitPriceNpr" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "RetailerOrderLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Invoice" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "retailerId" UUID NOT NULL,
    "retailerOrderId" UUID,
    "warehouseId" UUID NOT NULL,
    "invoiceDate" DATE NOT NULL,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'DRAFT',
    "subtotalNpr" DECIMAL(14,2) NOT NULL,
    "taxAmountNpr" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "discountNpr" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalAmountNpr" DECIMAL(14,2) NOT NULL,
    "notes" TEXT,
    "confirmationIdempotencyKey" TEXT,
    "confirmedById" UUID,
    "confirmedAt" TIMESTAMP(3),
    "stockDeductedAt" TIMESTAMP(3),
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvoiceLine" (
    "id" UUID NOT NULL,
    "invoiceId" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "retailerOrderLineId" UUID,
    "variantId" UUID NOT NULL,
    "batchId" UUID,
    "cases" DECIMAL(12,2) NOT NULL,
    "quantityBase" DECIMAL(14,4) NOT NULL,
    "unitPriceNpr" DECIMAL(12,2) NOT NULL,
    "taxAmountNpr" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "lineTotalNpr" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "InvoiceLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" UUID NOT NULL,
    "organizationId" UUID,
    "userId" UUID NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "entityType" TEXT,
    "entityId" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" UUID NOT NULL,
    "organizationId" UUID,
    "actorUserId" UUID,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "metadata" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Organization_code_key" ON "Organization"("code");

-- CreateIndex
CREATE INDEX "Organization_type_status_idx" ON "Organization"("type", "status");

-- CreateIndex
CREATE UNIQUE INDEX "OrganizationSettings_organizationId_key" ON "OrganizationSettings"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "OrganizationApplication_activationTokenHash_key" ON "OrganizationApplication"("activationTokenHash");

-- CreateIndex
CREATE INDEX "OrganizationApplication_status_applicationType_idx" ON "OrganizationApplication"("status", "applicationType");

-- CreateIndex
CREATE INDEX "OrganizationApplication_applicantEmail_idx" ON "OrganizationApplication"("applicantEmail");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_organizationId_role_status_idx" ON "User"("organizationId", "role", "status");

-- CreateIndex
CREATE UNIQUE INDEX "User_id_organizationId_key" ON "User"("id", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "User_organizationId_employeeCode_key" ON "User"("organizationId", "employeeCode");

-- CreateIndex
CREATE INDEX "UserWarehouseScope_organizationId_userId_idx" ON "UserWarehouseScope"("organizationId", "userId");

-- CreateIndex
CREATE INDEX "UserWarehouseScope_warehouseId_idx" ON "UserWarehouseScope"("warehouseId");

-- CreateIndex
CREATE UNIQUE INDEX "UserWarehouseScope_userId_warehouseId_key" ON "UserWarehouseScope"("userId", "warehouseId");

-- CreateIndex
CREATE UNIQUE INDEX "UserInvitation_tokenHash_key" ON "UserInvitation"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "UserInvitation_createdUserId_key" ON "UserInvitation"("createdUserId");

-- CreateIndex
CREATE INDEX "UserInvitation_organizationId_status_idx" ON "UserInvitation"("organizationId", "status");

-- CreateIndex
CREATE INDEX "UserInvitation_email_status_idx" ON "UserInvitation"("email", "status");

-- CreateIndex
CREATE INDEX "CompanyDistributorConnection_companyId_distributorId_status_idx" ON "CompanyDistributorConnection"("companyId", "distributorId", "status");

-- CreateIndex
CREATE INDEX "CompanyDistributorConnection_distributorId_status_idx" ON "CompanyDistributorConnection"("distributorId", "status");

-- CreateIndex
CREATE INDEX "CompanyDistributorConnection_companyId_status_idx" ON "CompanyDistributorConnection"("companyId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyDistributorConnection_id_companyId_distributorId_key" ON "CompanyDistributorConnection"("id", "companyId", "distributorId");

-- CreateIndex
CREATE INDEX "DistributorSponsorship_distributorId_status_idx" ON "DistributorSponsorship"("distributorId", "status");

-- CreateIndex
CREATE INDEX "DistributorSponsorship_companyId_status_idx" ON "DistributorSponsorship"("companyId", "status");

-- CreateIndex
CREATE INDEX "Supplier_organizationId_status_idx" ON "Supplier"("organizationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Supplier_id_organizationId_key" ON "Supplier"("id", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "Supplier_organizationId_code_key" ON "Supplier"("organizationId", "code");

-- CreateIndex
CREATE INDEX "Category_organizationId_status_idx" ON "Category"("organizationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Category_id_organizationId_key" ON "Category"("id", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "Category_organizationId_code_key" ON "Category"("organizationId", "code");

-- CreateIndex
CREATE INDEX "Product_organizationId_status_idx" ON "Product"("organizationId", "status");

-- CreateIndex
CREATE INDEX "Product_sourceProductId_idx" ON "Product"("sourceProductId");

-- CreateIndex
CREATE UNIQUE INDEX "Product_id_organizationId_key" ON "Product"("id", "organizationId");

-- CreateIndex
CREATE INDEX "ProductVariant_organizationId_status_idx" ON "ProductVariant"("organizationId", "status");

-- CreateIndex
CREATE INDEX "ProductVariant_organizationId_barcode_idx" ON "ProductVariant"("organizationId", "barcode");

-- CreateIndex
CREATE INDEX "ProductVariant_productId_idx" ON "ProductVariant"("productId");

-- CreateIndex
CREATE INDEX "ProductVariant_sourceVariantId_idx" ON "ProductVariant"("sourceVariantId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductVariant_id_organizationId_key" ON "ProductVariant"("id", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductVariant_id_organizationId_productId_key" ON "ProductVariant"("id", "organizationId", "productId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductVariant_organizationId_skuCode_key" ON "ProductVariant"("organizationId", "skuCode");

-- CreateIndex
CREATE UNIQUE INDEX "VariantUnit_variantId_unitName_key" ON "VariantUnit"("variantId", "unitName");

-- CreateIndex
CREATE INDEX "ProductShare_distributorId_isActive_idx" ON "ProductShare"("distributorId", "isActive");

-- CreateIndex
CREATE INDEX "ProductShare_companyId_productId_idx" ON "ProductShare"("companyId", "productId");

-- CreateIndex
CREATE INDEX "ProductShare_variantId_idx" ON "ProductShare"("variantId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductShare_connectionId_productId_variantId_key" ON "ProductShare"("connectionId", "productId", "variantId");

-- CreateIndex
CREATE INDEX "DistributorProductLink_companyId_companyVariantId_idx" ON "DistributorProductLink"("companyId", "companyVariantId");

-- CreateIndex
CREATE INDEX "DistributorProductLink_distributorId_isActive_idx" ON "DistributorProductLink"("distributorId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "DistributorProductLink_id_distributorId_distributorVariantI_key" ON "DistributorProductLink"("id", "distributorId", "distributorVariantId");

-- CreateIndex
CREATE UNIQUE INDEX "DistributorProductLink_full_mapping_key" ON "DistributorProductLink"("id", "distributorId", "distributorVariantId", "companyId", "companyVariantId");

-- CreateIndex
CREATE UNIQUE INDEX "DistributorProductLink_distributorId_distributorVariantId_c_key" ON "DistributorProductLink"("distributorId", "distributorVariantId", "companyVariantId");

-- CreateIndex
CREATE INDEX "Batch_organizationId_expiryDate_idx" ON "Batch"("organizationId", "expiryDate");

-- CreateIndex
CREATE UNIQUE INDEX "Batch_id_organizationId_key" ON "Batch"("id", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "Batch_id_organizationId_variantId_key" ON "Batch"("id", "organizationId", "variantId");

-- CreateIndex
CREATE UNIQUE INDEX "Batch_organizationId_variantId_batchCode_key" ON "Batch"("organizationId", "variantId", "batchCode");

-- CreateIndex
CREATE INDEX "Warehouse_organizationId_type_status_idx" ON "Warehouse"("organizationId", "type", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Warehouse_id_organizationId_key" ON "Warehouse"("id", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "Warehouse_organizationId_code_key" ON "Warehouse"("organizationId", "code");

-- CreateIndex
CREATE INDEX "InventoryBalance_organizationId_variantId_idx" ON "InventoryBalance"("organizationId", "variantId");

-- CreateIndex
CREATE INDEX "InventoryBalance_organizationId_warehouseId_idx" ON "InventoryBalance"("organizationId", "warehouseId");

-- CreateIndex
CREATE UNIQUE INDEX "InventoryBalance_warehouseId_variantId_batchId_key" ON "InventoryBalance"("warehouseId", "variantId", "batchId");

-- CreateIndex
CREATE UNIQUE INDEX "StockMovement_reversesMovementId_key" ON "StockMovement"("reversesMovementId");

-- CreateIndex
CREATE INDEX "StockMovement_organizationId_movementDate_idx" ON "StockMovement"("organizationId", "movementDate");

-- CreateIndex
CREATE INDEX "StockMovement_organizationId_variantId_idx" ON "StockMovement"("organizationId", "variantId");

-- CreateIndex
CREATE INDEX "StockMovement_organizationId_invoiceLineId_idx" ON "StockMovement"("organizationId", "invoiceLineId");

-- CreateIndex
CREATE INDEX "StockMovement_organizationId_batchId_idx" ON "StockMovement"("organizationId", "batchId");

-- CreateIndex
CREATE INDEX "StockMovement_dispatchId_idx" ON "StockMovement"("dispatchId");

-- CreateIndex
CREATE INDEX "StockMovement_goodsReceiptId_idx" ON "StockMovement"("goodsReceiptId");

-- CreateIndex
CREATE INDEX "StockMovement_invoiceId_idx" ON "StockMovement"("invoiceId");

-- CreateIndex
CREATE INDEX "StockMovement_stockTransferId_idx" ON "StockMovement"("stockTransferId");

-- CreateIndex
CREATE INDEX "StockMovement_adjustmentRequestId_idx" ON "StockMovement"("adjustmentRequestId");

-- CreateIndex
CREATE INDEX "StockMovement_purchaseOrderId_idx" ON "StockMovement"("purchaseOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "StockMovement_organizationId_idempotencyKey_key" ON "StockMovement"("organizationId", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "StockMovement_organizationId_invoiceLineId_batchId_movement_key" ON "StockMovement"("organizationId", "invoiceLineId", "batchId", "movementType");

-- CreateIndex
CREATE INDEX "StockCount_organizationId_warehouseId_asOfDate_idx" ON "StockCount"("organizationId", "warehouseId", "asOfDate");

-- CreateIndex
CREATE INDEX "StockAdjustmentRequest_organizationId_status_idx" ON "StockAdjustmentRequest"("organizationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "StockAdjustmentRequest_id_organizationId_key" ON "StockAdjustmentRequest"("id", "organizationId");

-- CreateIndex
CREATE INDEX "PurchaseOrder_sellerOrganizationId_status_idx" ON "PurchaseOrder"("sellerOrganizationId", "status");

-- CreateIndex
CREATE INDEX "PurchaseOrder_buyerOrganizationId_status_idx" ON "PurchaseOrder"("buyerOrganizationId", "status");

-- CreateIndex
CREATE INDEX "PurchaseOrder_externalSupplierId_idx" ON "PurchaseOrder"("externalSupplierId");

-- CreateIndex
CREATE INDEX "PurchaseOrder_connectionId_idx" ON "PurchaseOrder"("connectionId");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrder_id_buyerOrganizationId_key" ON "PurchaseOrder"("id", "buyerOrganizationId");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrder_id_buyerOrganizationId_sellerOrganizationId_key" ON "PurchaseOrder"("id", "buyerOrganizationId", "sellerOrganizationId");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrder_buyerOrganizationId_poNumber_key" ON "PurchaseOrder"("buyerOrganizationId", "poNumber");

-- CreateIndex
CREATE INDEX "PurchaseOrderLine_purchaseOrderId_idx" ON "PurchaseOrderLine"("purchaseOrderId");

-- CreateIndex
CREATE INDEX "PurchaseOrderLine_buyerOrganizationId_variantId_idx" ON "PurchaseOrderLine"("buyerOrganizationId", "variantId");

-- CreateIndex
CREATE INDEX "PurchaseOrderLine_variantOrganizationId_variantId_idx" ON "PurchaseOrderLine"("variantOrganizationId", "variantId");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrderLine_id_purchaseOrderId_variantOrganizationId__key" ON "PurchaseOrderLine"("id", "purchaseOrderId", "variantOrganizationId", "variantId");

-- CreateIndex
CREATE INDEX "Dispatch_receiverOrganizationId_status_idx" ON "Dispatch"("receiverOrganizationId", "status");

-- CreateIndex
CREATE INDEX "Dispatch_senderOrganizationId_status_idx" ON "Dispatch"("senderOrganizationId", "status");

-- CreateIndex
CREATE INDEX "Dispatch_purchaseOrderId_idx" ON "Dispatch"("purchaseOrderId");

-- CreateIndex
CREATE INDEX "Dispatch_connectionId_idx" ON "Dispatch"("connectionId");

-- CreateIndex
CREATE UNIQUE INDEX "Dispatch_id_senderOrganizationId_key" ON "Dispatch"("id", "senderOrganizationId");

-- CreateIndex
CREATE UNIQUE INDEX "Dispatch_id_receiverOrganizationId_key" ON "Dispatch"("id", "receiverOrganizationId");

-- CreateIndex
CREATE UNIQUE INDEX "Dispatch_id_senderOrganizationId_purchaseOrderId_key" ON "Dispatch"("id", "senderOrganizationId", "purchaseOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "Dispatch_senderOrganizationId_challanNumber_key" ON "Dispatch"("senderOrganizationId", "challanNumber");

-- CreateIndex
CREATE INDEX "DispatchLine_dispatchId_idx" ON "DispatchLine"("dispatchId");

-- CreateIndex
CREATE INDEX "DispatchLine_purchaseOrderId_idx" ON "DispatchLine"("purchaseOrderId");

-- CreateIndex
CREATE INDEX "DispatchLine_purchaseOrderLineId_idx" ON "DispatchLine"("purchaseOrderLineId");

-- CreateIndex
CREATE INDEX "DispatchLine_variantId_idx" ON "DispatchLine"("variantId");

-- CreateIndex
CREATE UNIQUE INDEX "DispatchLine_id_senderOrganizationId_variantId_key" ON "DispatchLine"("id", "senderOrganizationId", "variantId");

-- CreateIndex
CREATE INDEX "GoodsReceipt_receiverOrganizationId_receivedDate_idx" ON "GoodsReceipt"("receiverOrganizationId", "receivedDate");

-- CreateIndex
CREATE INDEX "GoodsReceipt_dispatchId_idx" ON "GoodsReceipt"("dispatchId");

-- CreateIndex
CREATE INDEX "GoodsReceipt_purchaseOrderId_idx" ON "GoodsReceipt"("purchaseOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "GoodsReceipt_id_receiverOrganizationId_key" ON "GoodsReceipt"("id", "receiverOrganizationId");

-- CreateIndex
CREATE UNIQUE INDEX "GoodsReceipt_receiverOrganizationId_grnNumber_key" ON "GoodsReceipt"("receiverOrganizationId", "grnNumber");

-- CreateIndex
CREATE INDEX "GoodsReceiptLine_goodsReceiptId_idx" ON "GoodsReceiptLine"("goodsReceiptId");

-- CreateIndex
CREATE INDEX "GoodsReceiptLine_dispatchLineId_idx" ON "GoodsReceiptLine"("dispatchLineId");

-- CreateIndex
CREATE INDEX "GoodsReceiptLine_distributorProductLinkId_idx" ON "GoodsReceiptLine"("distributorProductLinkId");

-- CreateIndex
CREATE INDEX "GoodsReceiptLine_variantId_idx" ON "GoodsReceiptLine"("variantId");

-- CreateIndex
CREATE INDEX "StockTransfer_organizationId_status_idx" ON "StockTransfer"("organizationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "StockTransfer_id_organizationId_key" ON "StockTransfer"("id", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "StockTransfer_organizationId_transferNumber_key" ON "StockTransfer"("organizationId", "transferNumber");

-- CreateIndex
CREATE INDEX "StockTransferLine_stockTransferId_idx" ON "StockTransferLine"("stockTransferId");

-- CreateIndex
CREATE INDEX "Beat_organizationId_status_idx" ON "Beat"("organizationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Beat_id_organizationId_key" ON "Beat"("id", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "Beat_organizationId_code_key" ON "Beat"("organizationId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "SalesmanProfile_userId_key" ON "SalesmanProfile"("userId");

-- CreateIndex
CREATE INDEX "SalesmanProfile_organizationId_activityStatus_idx" ON "SalesmanProfile"("organizationId", "activityStatus");

-- CreateIndex
CREATE UNIQUE INDEX "SalesmanProfile_userId_organizationId_key" ON "SalesmanProfile"("userId", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "SalesmanProfile_organizationId_salesmanCode_key" ON "SalesmanProfile"("organizationId", "salesmanCode");

-- CreateIndex
CREATE INDEX "Retailer_organizationId_status_idx" ON "Retailer"("organizationId", "status");

-- CreateIndex
CREATE INDEX "Retailer_organizationId_beatId_idx" ON "Retailer"("organizationId", "beatId");

-- CreateIndex
CREATE UNIQUE INDEX "Retailer_id_organizationId_key" ON "Retailer"("id", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "Retailer_organizationId_code_key" ON "Retailer"("organizationId", "code");

-- CreateIndex
CREATE INDEX "RetailerOrder_organizationId_status_orderDate_idx" ON "RetailerOrder"("organizationId", "status", "orderDate");

-- CreateIndex
CREATE INDEX "RetailerOrder_organizationId_retailerId_idx" ON "RetailerOrder"("organizationId", "retailerId");

-- CreateIndex
CREATE INDEX "RetailerOrder_salesmanId_orderDate_idx" ON "RetailerOrder"("salesmanId", "orderDate");

-- CreateIndex
CREATE UNIQUE INDEX "RetailerOrder_id_organizationId_key" ON "RetailerOrder"("id", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "RetailerOrder_organizationId_orderNumber_key" ON "RetailerOrder"("organizationId", "orderNumber");

-- CreateIndex
CREATE INDEX "RetailerOrderLine_retailerOrderId_idx" ON "RetailerOrderLine"("retailerOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "RetailerOrderLine_id_organizationId_key" ON "RetailerOrderLine"("id", "organizationId");

-- CreateIndex
CREATE INDEX "Invoice_organizationId_status_invoiceDate_idx" ON "Invoice"("organizationId", "status", "invoiceDate");

-- CreateIndex
CREATE INDEX "Invoice_retailerId_idx" ON "Invoice"("retailerId");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_id_organizationId_key" ON "Invoice"("id", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_organizationId_invoiceNumber_key" ON "Invoice"("organizationId", "invoiceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_organizationId_confirmationIdempotencyKey_key" ON "Invoice"("organizationId", "confirmationIdempotencyKey");

-- CreateIndex
CREATE INDEX "InvoiceLine_invoiceId_idx" ON "InvoiceLine"("invoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "InvoiceLine_id_organizationId_key" ON "InvoiceLine"("id", "organizationId");

-- CreateIndex
CREATE INDEX "Notification_userId_isRead_createdAt_idx" ON "Notification"("userId", "isRead", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_organizationId_createdAt_idx" ON "AuditLog"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- AddForeignKey
ALTER TABLE "OrganizationSettings" ADD CONSTRAINT "OrganizationSettings_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationApplication" ADD CONSTRAINT "OrganizationApplication_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationApplication" ADD CONSTRAINT "OrganizationApplication_createdOrganizationId_fkey" FOREIGN KEY ("createdOrganizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationApplication" ADD CONSTRAINT "OrganizationApplication_targetOrganizationId_fkey" FOREIGN KEY ("targetOrganizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserWarehouseScope" ADD CONSTRAINT "UserWarehouseScope_userId_organizationId_fkey" FOREIGN KEY ("userId", "organizationId") REFERENCES "User"("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserWarehouseScope" ADD CONSTRAINT "UserWarehouseScope_warehouseId_organizationId_fkey" FOREIGN KEY ("warehouseId", "organizationId") REFERENCES "Warehouse"("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserInvitation" ADD CONSTRAINT "UserInvitation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserInvitation" ADD CONSTRAINT "UserInvitation_targetOrganizationId_fkey" FOREIGN KEY ("targetOrganizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserInvitation" ADD CONSTRAINT "UserInvitation_invitedById_organizationId_fkey" FOREIGN KEY ("invitedById", "organizationId") REFERENCES "User"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserInvitation" ADD CONSTRAINT "UserInvitation_createdUserId_fkey" FOREIGN KEY ("createdUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyDistributorConnection" ADD CONSTRAINT "CompanyDistributorConnection_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyDistributorConnection" ADD CONSTRAINT "CompanyDistributorConnection_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyDistributorConnection" ADD CONSTRAINT "CompanyDistributorConnection_requestedByUserId_fkey" FOREIGN KEY ("requestedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyDistributorConnection" ADD CONSTRAINT "CompanyDistributorConnection_approvedByUserId_fkey" FOREIGN KEY ("approvedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DistributorSponsorship" ADD CONSTRAINT "DistributorSponsorship_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DistributorSponsorship" ADD CONSTRAINT "DistributorSponsorship_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DistributorSponsorship" ADD CONSTRAINT "DistributorSponsorship_connectionId_companyId_distributorI_fkey" FOREIGN KEY ("connectionId", "companyId", "distributorId") REFERENCES "CompanyDistributorConnection"("id", "companyId", "distributorId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DistributorSponsorship" ADD CONSTRAINT "DistributorSponsorship_upgradeApplicationId_fkey" FOREIGN KEY ("upgradeApplicationId") REFERENCES "OrganizationApplication"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Supplier" ADD CONSTRAINT "Supplier_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Supplier" ADD CONSTRAINT "Supplier_linkedCompanyId_fkey" FOREIGN KEY ("linkedCompanyId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_organizationId_fkey" FOREIGN KEY ("categoryId", "organizationId") REFERENCES "Category"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_supplierId_organizationId_fkey" FOREIGN KEY ("supplierId", "organizationId") REFERENCES "Supplier"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_sourceProductId_fkey" FOREIGN KEY ("sourceProductId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_productId_organizationId_fkey" FOREIGN KEY ("productId", "organizationId") REFERENCES "Product"("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_sourceVariantId_fkey" FOREIGN KEY ("sourceVariantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VariantUnit" ADD CONSTRAINT "VariantUnit_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductShare" ADD CONSTRAINT "ProductShare_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductShare" ADD CONSTRAINT "ProductShare_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductShare" ADD CONSTRAINT "ProductShare_connectionId_companyId_distributorId_fkey" FOREIGN KEY ("connectionId", "companyId", "distributorId") REFERENCES "CompanyDistributorConnection"("id", "companyId", "distributorId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductShare" ADD CONSTRAINT "ProductShare_productId_companyId_fkey" FOREIGN KEY ("productId", "companyId") REFERENCES "Product"("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductShare" ADD CONSTRAINT "ProductShare_variantId_companyId_productId_fkey" FOREIGN KEY ("variantId", "companyId", "productId") REFERENCES "ProductVariant"("id", "organizationId", "productId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DistributorProductLink" ADD CONSTRAINT "DistributorProductLink_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DistributorProductLink" ADD CONSTRAINT "DistributorProductLink_distributorVariantId_distributorId_fkey" FOREIGN KEY ("distributorVariantId", "distributorId") REFERENCES "ProductVariant"("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DistributorProductLink" ADD CONSTRAINT "DistributorProductLink_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DistributorProductLink" ADD CONSTRAINT "DistributorProductLink_companyVariantId_companyId_fkey" FOREIGN KEY ("companyVariantId", "companyId") REFERENCES "ProductVariant"("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Batch" ADD CONSTRAINT "Batch_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Batch" ADD CONSTRAINT "Batch_variantId_organizationId_fkey" FOREIGN KEY ("variantId", "organizationId") REFERENCES "ProductVariant"("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Warehouse" ADD CONSTRAINT "Warehouse_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryBalance" ADD CONSTRAINT "InventoryBalance_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryBalance" ADD CONSTRAINT "InventoryBalance_warehouseId_organizationId_fkey" FOREIGN KEY ("warehouseId", "organizationId") REFERENCES "Warehouse"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryBalance" ADD CONSTRAINT "InventoryBalance_variantId_organizationId_fkey" FOREIGN KEY ("variantId", "organizationId") REFERENCES "ProductVariant"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryBalance" ADD CONSTRAINT "InventoryBalance_batchId_organizationId_variantId_fkey" FOREIGN KEY ("batchId", "organizationId", "variantId") REFERENCES "Batch"("id", "organizationId", "variantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_variantId_organizationId_fkey" FOREIGN KEY ("variantId", "organizationId") REFERENCES "ProductVariant"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_batchId_organizationId_variantId_fkey" FOREIGN KEY ("batchId", "organizationId", "variantId") REFERENCES "Batch"("id", "organizationId", "variantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_fromWarehouseId_organizationId_fkey" FOREIGN KEY ("fromWarehouseId", "organizationId") REFERENCES "Warehouse"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_toWarehouseId_organizationId_fkey" FOREIGN KEY ("toWarehouseId", "organizationId") REFERENCES "Warehouse"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_dispatchId_fkey" FOREIGN KEY ("dispatchId") REFERENCES "Dispatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_goodsReceiptId_organizationId_fkey" FOREIGN KEY ("goodsReceiptId", "organizationId") REFERENCES "GoodsReceipt"("id", "receiverOrganizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_stockTransferId_organizationId_fkey" FOREIGN KEY ("stockTransferId", "organizationId") REFERENCES "StockTransfer"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_invoiceId_organizationId_fkey" FOREIGN KEY ("invoiceId", "organizationId") REFERENCES "Invoice"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_invoiceLineId_organizationId_fkey" FOREIGN KEY ("invoiceLineId", "organizationId") REFERENCES "InvoiceLine"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_adjustmentRequestId_organizationId_fkey" FOREIGN KEY ("adjustmentRequestId", "organizationId") REFERENCES "StockAdjustmentRequest"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_reversesMovementId_fkey" FOREIGN KEY ("reversesMovementId") REFERENCES "StockMovement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_createdById_organizationId_fkey" FOREIGN KEY ("createdById", "organizationId") REFERENCES "User"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockCount" ADD CONSTRAINT "StockCount_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockCount" ADD CONSTRAINT "StockCount_warehouseId_organizationId_fkey" FOREIGN KEY ("warehouseId", "organizationId") REFERENCES "Warehouse"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockCount" ADD CONSTRAINT "StockCount_variantId_organizationId_fkey" FOREIGN KEY ("variantId", "organizationId") REFERENCES "ProductVariant"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockCount" ADD CONSTRAINT "StockCount_batchId_organizationId_variantId_fkey" FOREIGN KEY ("batchId", "organizationId", "variantId") REFERENCES "Batch"("id", "organizationId", "variantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockCount" ADD CONSTRAINT "StockCount_createdById_organizationId_fkey" FOREIGN KEY ("createdById", "organizationId") REFERENCES "User"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAdjustmentRequest" ADD CONSTRAINT "StockAdjustmentRequest_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAdjustmentRequest" ADD CONSTRAINT "StockAdjustmentRequest_warehouseId_organizationId_fkey" FOREIGN KEY ("warehouseId", "organizationId") REFERENCES "Warehouse"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAdjustmentRequest" ADD CONSTRAINT "StockAdjustmentRequest_variantId_organizationId_fkey" FOREIGN KEY ("variantId", "organizationId") REFERENCES "ProductVariant"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAdjustmentRequest" ADD CONSTRAINT "StockAdjustmentRequest_batchId_organizationId_variantId_fkey" FOREIGN KEY ("batchId", "organizationId", "variantId") REFERENCES "Batch"("id", "organizationId", "variantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAdjustmentRequest" ADD CONSTRAINT "StockAdjustmentRequest_requestedById_organizationId_fkey" FOREIGN KEY ("requestedById", "organizationId") REFERENCES "User"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAdjustmentRequest" ADD CONSTRAINT "StockAdjustmentRequest_decidedById_organizationId_fkey" FOREIGN KEY ("decidedById", "organizationId") REFERENCES "User"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_buyerOrganizationId_fkey" FOREIGN KEY ("buyerOrganizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_sellerOrganizationId_fkey" FOREIGN KEY ("sellerOrganizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_externalSupplierId_buyerOrganizationId_fkey" FOREIGN KEY ("externalSupplierId", "buyerOrganizationId") REFERENCES "Supplier"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_connectionId_sellerOrganizationId_buyerOrgan_fkey" FOREIGN KEY ("connectionId", "sellerOrganizationId", "buyerOrganizationId") REFERENCES "CompanyDistributorConnection"("id", "companyId", "distributorId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_destinationWarehouseId_buyerOrganizationId_fkey" FOREIGN KEY ("destinationWarehouseId", "buyerOrganizationId") REFERENCES "Warehouse"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_createdById_buyerOrganizationId_fkey" FOREIGN KEY ("createdById", "buyerOrganizationId") REFERENCES "User"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrderLine" ADD CONSTRAINT "PurchaseOrderLine_purchaseOrderId_buyerOrganizationId_fkey" FOREIGN KEY ("purchaseOrderId", "buyerOrganizationId") REFERENCES "PurchaseOrder"("id", "buyerOrganizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrderLine" ADD CONSTRAINT "PurchaseOrderLine_variantId_variantOrganizationId_fkey" FOREIGN KEY ("variantId", "variantOrganizationId") REFERENCES "ProductVariant"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dispatch" ADD CONSTRAINT "Dispatch_senderOrganizationId_fkey" FOREIGN KEY ("senderOrganizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dispatch" ADD CONSTRAINT "Dispatch_receiverOrganizationId_fkey" FOREIGN KEY ("receiverOrganizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dispatch" ADD CONSTRAINT "Dispatch_connectionId_senderOrganizationId_receiverOrganiz_fkey" FOREIGN KEY ("connectionId", "senderOrganizationId", "receiverOrganizationId") REFERENCES "CompanyDistributorConnection"("id", "companyId", "distributorId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dispatch" ADD CONSTRAINT "Dispatch_purchaseOrderId_receiverOrganizationId_senderOrga_fkey" FOREIGN KEY ("purchaseOrderId", "receiverOrganizationId", "senderOrganizationId") REFERENCES "PurchaseOrder"("id", "buyerOrganizationId", "sellerOrganizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dispatch" ADD CONSTRAINT "Dispatch_fromWarehouseId_senderOrganizationId_fkey" FOREIGN KEY ("fromWarehouseId", "senderOrganizationId") REFERENCES "Warehouse"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dispatch" ADD CONSTRAINT "Dispatch_toWarehouseId_receiverOrganizationId_fkey" FOREIGN KEY ("toWarehouseId", "receiverOrganizationId") REFERENCES "Warehouse"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dispatch" ADD CONSTRAINT "Dispatch_inTransitWarehouseId_senderOrganizationId_fkey" FOREIGN KEY ("inTransitWarehouseId", "senderOrganizationId") REFERENCES "Warehouse"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dispatch" ADD CONSTRAINT "Dispatch_createdById_senderOrganizationId_fkey" FOREIGN KEY ("createdById", "senderOrganizationId") REFERENCES "User"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DispatchLine" ADD CONSTRAINT "DispatchLine_dispatchId_senderOrganizationId_fkey" FOREIGN KEY ("dispatchId", "senderOrganizationId") REFERENCES "Dispatch"("id", "senderOrganizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DispatchLine" ADD CONSTRAINT "DispatchLine_purchaseOrderLineId_purchaseOrderId_senderOrg_fkey" FOREIGN KEY ("purchaseOrderLineId", "purchaseOrderId", "senderOrganizationId", "variantId") REFERENCES "PurchaseOrderLine"("id", "purchaseOrderId", "variantOrganizationId", "variantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DispatchLine" ADD CONSTRAINT "DispatchLine_variantId_senderOrganizationId_fkey" FOREIGN KEY ("variantId", "senderOrganizationId") REFERENCES "ProductVariant"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DispatchLine" ADD CONSTRAINT "DispatchLine_batchId_senderOrganizationId_variantId_fkey" FOREIGN KEY ("batchId", "senderOrganizationId", "variantId") REFERENCES "Batch"("id", "organizationId", "variantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceipt" ADD CONSTRAINT "GoodsReceipt_receiverOrganizationId_fkey" FOREIGN KEY ("receiverOrganizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceipt" ADD CONSTRAINT "GoodsReceipt_dispatchId_receiverOrganizationId_fkey" FOREIGN KEY ("dispatchId", "receiverOrganizationId") REFERENCES "Dispatch"("id", "receiverOrganizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceipt" ADD CONSTRAINT "GoodsReceipt_purchaseOrderId_receiverOrganizationId_fkey" FOREIGN KEY ("purchaseOrderId", "receiverOrganizationId") REFERENCES "PurchaseOrder"("id", "buyerOrganizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceipt" ADD CONSTRAINT "GoodsReceipt_warehouseId_receiverOrganizationId_fkey" FOREIGN KEY ("warehouseId", "receiverOrganizationId") REFERENCES "Warehouse"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceipt" ADD CONSTRAINT "GoodsReceipt_receivedById_receiverOrganizationId_fkey" FOREIGN KEY ("receivedById", "receiverOrganizationId") REFERENCES "User"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceiptLine" ADD CONSTRAINT "GoodsReceiptLine_goodsReceiptId_receiverOrganizationId_fkey" FOREIGN KEY ("goodsReceiptId", "receiverOrganizationId") REFERENCES "GoodsReceipt"("id", "receiverOrganizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceiptLine" ADD CONSTRAINT "GoodsReceiptLine_dispatchLineId_senderOrganizationId_compa_fkey" FOREIGN KEY ("dispatchLineId", "senderOrganizationId", "companyVariantId") REFERENCES "DispatchLine"("id", "senderOrganizationId", "variantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceiptLine" ADD CONSTRAINT "GoodsReceiptLine_distributorProductLinkId_receiverOrganiza_fkey" FOREIGN KEY ("distributorProductLinkId", "receiverOrganizationId", "variantId", "senderOrganizationId", "companyVariantId") REFERENCES "DistributorProductLink"("id", "distributorId", "distributorVariantId", "companyId", "companyVariantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceiptLine" ADD CONSTRAINT "GoodsReceiptLine_variantId_receiverOrganizationId_fkey" FOREIGN KEY ("variantId", "receiverOrganizationId") REFERENCES "ProductVariant"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceiptLine" ADD CONSTRAINT "GoodsReceiptLine_batchId_receiverOrganizationId_variantId_fkey" FOREIGN KEY ("batchId", "receiverOrganizationId", "variantId") REFERENCES "Batch"("id", "organizationId", "variantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockTransfer" ADD CONSTRAINT "StockTransfer_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockTransfer" ADD CONSTRAINT "StockTransfer_fromWarehouseId_organizationId_fkey" FOREIGN KEY ("fromWarehouseId", "organizationId") REFERENCES "Warehouse"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockTransfer" ADD CONSTRAINT "StockTransfer_toWarehouseId_organizationId_fkey" FOREIGN KEY ("toWarehouseId", "organizationId") REFERENCES "Warehouse"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockTransfer" ADD CONSTRAINT "StockTransfer_createdById_organizationId_fkey" FOREIGN KEY ("createdById", "organizationId") REFERENCES "User"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockTransferLine" ADD CONSTRAINT "StockTransferLine_stockTransferId_organizationId_fkey" FOREIGN KEY ("stockTransferId", "organizationId") REFERENCES "StockTransfer"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockTransferLine" ADD CONSTRAINT "StockTransferLine_variantId_organizationId_fkey" FOREIGN KEY ("variantId", "organizationId") REFERENCES "ProductVariant"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockTransferLine" ADD CONSTRAINT "StockTransferLine_batchId_organizationId_variantId_fkey" FOREIGN KEY ("batchId", "organizationId", "variantId") REFERENCES "Batch"("id", "organizationId", "variantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Beat" ADD CONSTRAINT "Beat_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesmanProfile" ADD CONSTRAINT "SalesmanProfile_userId_organizationId_fkey" FOREIGN KEY ("userId", "organizationId") REFERENCES "User"("id", "organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesmanProfile" ADD CONSTRAINT "SalesmanProfile_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesmanProfile" ADD CONSTRAINT "SalesmanProfile_assignedBeatId_organizationId_fkey" FOREIGN KEY ("assignedBeatId", "organizationId") REFERENCES "Beat"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Retailer" ADD CONSTRAINT "Retailer_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Retailer" ADD CONSTRAINT "Retailer_beatId_organizationId_fkey" FOREIGN KEY ("beatId", "organizationId") REFERENCES "Beat"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RetailerOrder" ADD CONSTRAINT "RetailerOrder_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RetailerOrder" ADD CONSTRAINT "RetailerOrder_retailerId_organizationId_fkey" FOREIGN KEY ("retailerId", "organizationId") REFERENCES "Retailer"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RetailerOrder" ADD CONSTRAINT "RetailerOrder_salesmanId_organizationId_fkey" FOREIGN KEY ("salesmanId", "organizationId") REFERENCES "User"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RetailerOrder" ADD CONSTRAINT "RetailerOrder_beatId_organizationId_fkey" FOREIGN KEY ("beatId", "organizationId") REFERENCES "Beat"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RetailerOrderLine" ADD CONSTRAINT "RetailerOrderLine_retailerOrderId_organizationId_fkey" FOREIGN KEY ("retailerOrderId", "organizationId") REFERENCES "RetailerOrder"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RetailerOrderLine" ADD CONSTRAINT "RetailerOrderLine_variantId_organizationId_fkey" FOREIGN KEY ("variantId", "organizationId") REFERENCES "ProductVariant"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_retailerId_organizationId_fkey" FOREIGN KEY ("retailerId", "organizationId") REFERENCES "Retailer"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_retailerOrderId_organizationId_fkey" FOREIGN KEY ("retailerOrderId", "organizationId") REFERENCES "RetailerOrder"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_warehouseId_organizationId_fkey" FOREIGN KEY ("warehouseId", "organizationId") REFERENCES "Warehouse"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_confirmedById_organizationId_fkey" FOREIGN KEY ("confirmedById", "organizationId") REFERENCES "User"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_createdById_organizationId_fkey" FOREIGN KEY ("createdById", "organizationId") REFERENCES "User"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceLine" ADD CONSTRAINT "InvoiceLine_invoiceId_organizationId_fkey" FOREIGN KEY ("invoiceId", "organizationId") REFERENCES "Invoice"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceLine" ADD CONSTRAINT "InvoiceLine_retailerOrderLineId_organizationId_fkey" FOREIGN KEY ("retailerOrderLineId", "organizationId") REFERENCES "RetailerOrderLine"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceLine" ADD CONSTRAINT "InvoiceLine_variantId_organizationId_fkey" FOREIGN KEY ("variantId", "organizationId") REFERENCES "ProductVariant"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvoiceLine" ADD CONSTRAINT "InvoiceLine_batchId_organizationId_variantId_fkey" FOREIGN KEY ("batchId", "organizationId", "variantId") REFERENCES "Batch"("id", "organizationId", "variantId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
