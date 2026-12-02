-- Forward migration: Remove independent distributor, upgrade workflow, sponsorship, and external supplier objects
-- Preserves Company -> Distributor connections, sponsorship flags/invitations, and all core business workflows.

-- 1. Drop foreign keys referencing removed columns/tables/indexes first
ALTER TABLE "OrganizationApplication"
  DROP CONSTRAINT IF EXISTS "OrganizationApplication_targetOrganizationId_fkey";

ALTER TABLE "Product"
  DROP CONSTRAINT IF EXISTS "Product_supplierId_organizationId_fkey";

ALTER TABLE "PurchaseOrder"
  DROP CONSTRAINT IF EXISTS "PurchaseOrder_externalSupplierId_buyerOrganizationId_fkey";

-- 2. Drop obsolete constraints & indexes safely
ALTER TABLE "Organization"
  DROP CONSTRAINT IF EXISTS "Organization_type_distributorMode_chk";

ALTER TABLE "PurchaseOrder"
  DROP CONSTRAINT IF EXISTS "PurchaseOrder_single_source_chk";

DROP INDEX IF EXISTS "PurchaseOrder_externalSupplierId_idx";
DROP INDEX IF EXISTS "DistributorSponsorship_active_distributor_key";
DROP INDEX IF EXISTS "DistributorSponsorship_distributorId_status_idx";
DROP INDEX IF EXISTS "DistributorSponsorship_companyId_status_idx";
DROP INDEX IF EXISTS "Supplier_id_organizationId_key";
DROP INDEX IF EXISTS "Supplier_organizationId_code_key";
DROP INDEX IF EXISTS "Supplier_organizationId_status_idx";

-- 3. Drop obsolete columns
ALTER TABLE "Organization"
  DROP COLUMN IF EXISTS "distributorMode",
  DROP COLUMN IF EXISTS "upgradedToIndependentAt";

ALTER TABLE "OrganizationApplication"
  DROP COLUMN IF EXISTS "targetOrganizationId";

ALTER TABLE "Product"
  DROP COLUMN IF EXISTS "supplierId";

ALTER TABLE "PurchaseOrder"
  DROP COLUMN IF EXISTS "externalSupplierId";

-- 4. Drop obsolete tables and trigger functions
DROP TABLE IF EXISTS "DistributorSponsorship" CASCADE;
DROP TABLE IF EXISTS "Supplier" CASCADE;
DROP FUNCTION IF EXISTS enforce_sponsorship_org_types();

-- 5. Drop obsolete enums and narrow ApplicationType to COMPANY_REGISTRATION
DROP TYPE IF EXISTS "DistributorMode";
DROP TYPE IF EXISTS "SponsorshipStatus";

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'ApplicationType'
      AND e.enumlabel IN ('INDEPENDENT_DISTRIBUTOR', 'DISTRIBUTOR_UPGRADE')
  ) THEN
    CREATE TYPE "ApplicationType_new" AS ENUM ('COMPANY_REGISTRATION');
    ALTER TABLE "OrganizationApplication"
      ALTER COLUMN "applicationType" TYPE "ApplicationType_new"
      USING ("applicationType"::text::"ApplicationType_new");
    DROP TYPE "ApplicationType";
    ALTER TYPE "ApplicationType_new" RENAME TO "ApplicationType";
  END IF;
END $$;

-- 6. Reconcile PurchaseOrder constraint & PurchaseOrderLine trigger for Company -> Distributor POs only
ALTER TABLE "PurchaseOrder"
  ADD CONSTRAINT "PurchaseOrder_single_source_chk" CHECK (
    "sellerOrganizationId" IS NOT NULL
    AND "connectionId" IS NOT NULL
    AND "sellerOrganizationId" <> "buyerOrganizationId"
  );

CREATE OR REPLACE FUNCTION enforce_po_line_source_variant()
RETURNS TRIGGER AS $$
DECLARE
  v_seller_org_id UUID;
  v_connection_id UUID;
  v_product_id UUID;
  v_conn_status "ConnectionStatus";
  v_share_exists BOOLEAN;
BEGIN
  SELECT "sellerOrganizationId", "connectionId"
  INTO v_seller_org_id, v_connection_id
  FROM "PurchaseOrder"
  WHERE "id" = NEW."purchaseOrderId";

  IF v_seller_org_id IS NOT NULL THEN
    IF NEW."variantOrganizationId" <> v_seller_org_id THEN
      RAISE EXCEPTION 'Company PO line variantOrganizationId (%) must match sellerOrganizationId (%)',
        NEW."variantOrganizationId", v_seller_org_id;
    END IF;

    SELECT "status" INTO v_conn_status
    FROM "CompanyDistributorConnection"
    WHERE "id" = v_connection_id;

    IF v_conn_status IS DISTINCT FROM 'ACTIVE' THEN
      RAISE EXCEPTION 'PurchaseOrder connection % must be ACTIVE', v_connection_id;
    END IF;

    SELECT "productId" INTO v_product_id
    FROM "ProductVariant"
    WHERE "id" = NEW."variantId" AND "organizationId" = v_seller_org_id;

    SELECT EXISTS (
      SELECT 1 FROM "ProductShare" ps
      WHERE ps."connectionId" = v_connection_id
        AND ps."isActive" = TRUE
        AND ps."productId" = v_product_id
        AND (ps."variantId" = NEW."variantId" OR ps."variantId" IS NULL)
    ) INTO v_share_exists;

    IF NOT v_share_exists THEN
      RAISE EXCEPTION 'Variant % is not actively shared on connection %', NEW."variantId", v_connection_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_po_line_source_variant" ON "PurchaseOrderLine";
CREATE TRIGGER "trg_po_line_source_variant"
BEFORE INSERT OR UPDATE OF "purchaseOrderId", "variantOrganizationId", "variantId" ON "PurchaseOrderLine"
FOR EACH ROW EXECUTE FUNCTION enforce_po_line_source_variant();
