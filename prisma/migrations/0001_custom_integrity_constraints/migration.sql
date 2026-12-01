-- ============================================================================
-- Custom PostgreSQL Integrity Constraints, Partial Unique Indexes & Triggers
-- Nepal FMCG Inventory & Distribution Management System
--
-- Note: These constraints express PostgreSQL features not supported natively
-- in Prisma schema syntax (partial unique indexes, cross-column CHECKs, and
-- cross-table validation triggers). Apply after Prisma base table creation.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PARTIAL UNIQUE INDEXES (Nullable columns & historical state preservation)
-- ----------------------------------------------------------------------------

-- Allow re-requesting a Company-Distributor connection after REJECTED/TERMINATED
-- while preventing duplicate PENDING, ACTIVE, or SUSPENDED pairs.
CREATE UNIQUE INDEX IF NOT EXISTS "CompanyDistributorConnection_active_pair_key"
ON "CompanyDistributorConnection" ("companyId", "distributorId")
WHERE "status" IN ('PENDING', 'ACTIVE', 'SUSPENDED');

-- Allow at most one ACTIVE sponsorship per distributor while preserving
-- UPGRADED and TERMINATED historical sponsorship records.
CREATE UNIQUE INDEX IF NOT EXISTS "DistributorSponsorship_active_distributor_key"
ON "DistributorSponsorship" ("distributorId")
WHERE "status" = 'ACTIVE';

-- Enforce uniqueness for non-batch inventory balances where batchId IS NULL.
CREATE UNIQUE INDEX IF NOT EXISTS "InventoryBalance_warehouse_variant_null_batch_key"
ON "InventoryBalance" ("warehouseId", "variantId")
WHERE "batchId" IS NULL;

-- Prevent duplicate non-batch invoice-line stock movements where batchId IS NULL,
-- while allowing multiple FIFO batch movements when batchId IS NOT NULL.
CREATE UNIQUE INDEX IF NOT EXISTS "StockMovement_org_invoiceLine_movementType_null_batch_key"
ON "StockMovement" ("organizationId", "invoiceLineId", "movementType")
WHERE "batchId" IS NULL AND "invoiceLineId" IS NOT NULL;

-- Enforce uniqueness for whole-product shares where variantId IS NULL.
CREATE UNIQUE INDEX IF NOT EXISTS "ProductShare_connection_product_null_variant_key"
ON "ProductShare" ("connectionId", "productId")
WHERE "variantId" IS NULL;

-- ----------------------------------------------------------------------------
-- 2. CHECK CONSTRAINTS
-- ----------------------------------------------------------------------------

-- Organization type vs distributorMode / upgradedToIndependentAt compatibility
ALTER TABLE "Organization"
  DROP CONSTRAINT IF EXISTS "Organization_type_distributorMode_chk",
  ADD CONSTRAINT "Organization_type_distributorMode_chk" CHECK (
    (
      "type" = 'COMPANY'
      AND "distributorMode" IS NULL
      AND "upgradedToIndependentAt" IS NULL
    )
    OR
    (
      "type" = 'DISTRIBUTOR'
      AND "distributorMode" IS NOT NULL
      AND (
        "upgradedToIndependentAt" IS NULL
        OR "distributorMode" = 'INDEPENDENT'
      )
    )
  );

-- Only PLATFORM_ADMIN users may have organizationId IS NULL; all other roles require an organizationId
ALTER TABLE "User"
  DROP CONSTRAINT IF EXISTS "User_platform_admin_org_chk",
  ADD CONSTRAINT "User_platform_admin_org_chk" CHECK (
    ("role" = 'PLATFORM_ADMIN' AND "organizationId" IS NULL)
    OR ("role" <> 'PLATFORM_ADMIN' AND "organizationId" IS NOT NULL)
  );

-- PurchaseOrder must use exactly one source: connected company OR external supplier
ALTER TABLE "PurchaseOrder"
  DROP CONSTRAINT IF EXISTS "PurchaseOrder_single_source_chk",
  ADD CONSTRAINT "PurchaseOrder_single_source_chk" CHECK (
    (
      "sellerOrganizationId" IS NOT NULL
      AND "connectionId" IS NOT NULL
      AND "externalSupplierId" IS NULL
      AND "sellerOrganizationId" <> "buyerOrganizationId"
    )
    OR
    (
      "sellerOrganizationId" IS NULL
      AND "connectionId" IS NULL
      AND "externalSupplierId" IS NOT NULL
    )
  );

-- DispatchLine PO line linkage and quantity bounds
ALTER TABLE "DispatchLine"
  DROP CONSTRAINT IF EXISTS "DispatchLine_po_line_consistency_chk",
  ADD CONSTRAINT "DispatchLine_po_line_consistency_chk" CHECK (
    "purchaseOrderLineId" IS NULL OR "purchaseOrderId" IS NOT NULL
  );

ALTER TABLE "DispatchLine"
  DROP CONSTRAINT IF EXISTS "DispatchLine_quantities_chk",
  ADD CONSTRAINT "DispatchLine_quantities_chk" CHECK (
    "dispatchedBaseQty" > 0
    AND "receivedBaseQty" >= 0
    AND "discrepancyBaseQty" >= 0
    AND ("receivedBaseQty" + "discrepancyBaseQty") <= "dispatchedBaseQty"
  );

-- GoodsReceiptLine mapping completeness when receiving against a DispatchLine & quantity bounds
ALTER TABLE "GoodsReceiptLine"
  DROP CONSTRAINT IF EXISTS "GoodsReceiptLine_dispatch_mapping_chk",
  ADD CONSTRAINT "GoodsReceiptLine_dispatch_mapping_chk" CHECK (
    "dispatchLineId" IS NULL
    OR (
      "distributorProductLinkId" IS NOT NULL
      AND "senderOrganizationId" IS NOT NULL
      AND "companyVariantId" IS NOT NULL
    )
  );

ALTER TABLE "GoodsReceiptLine"
  DROP CONSTRAINT IF EXISTS "GoodsReceiptLine_quantities_chk",
  ADD CONSTRAINT "GoodsReceiptLine_quantities_chk" CHECK (
    "expectedBaseQty" >= 0
    AND "receivedBaseQty" >= 0
    AND "discrepancyBaseQty" >= 0
    AND ("receivedBaseQty" + "discrepancyBaseQty") <= "expectedBaseQty"
  );

-- InventoryBalance non-negative stock & reservation invariants
ALTER TABLE "InventoryBalance"
  DROP CONSTRAINT IF EXISTS "InventoryBalance_non_negative_chk",
  ADD CONSTRAINT "InventoryBalance_non_negative_chk" CHECK (
    "quantityBase" >= 0
    AND "reservedBase" >= 0
    AND "reservedBase" <= "quantityBase"
  );

-- StockMovement positive quantity, no self-reversal, and reversal consistency
ALTER TABLE "StockMovement"
  DROP CONSTRAINT IF EXISTS "StockMovement_quantity_and_reversal_chk",
  ADD CONSTRAINT "StockMovement_quantity_and_reversal_chk" CHECK (
    "quantityBase" > 0
    AND ("reversesMovementId" IS NULL OR "reversesMovementId" <> "id")
    AND (
      ("movementType" = 'REVERSAL' AND "reversesMovementId" IS NOT NULL)
      OR ("movementType" <> 'REVERSAL' AND "reversesMovementId" IS NULL)
    )
  );

-- CompanyDistributorConnection must link two distinct organizations
ALTER TABLE "CompanyDistributorConnection"
  DROP CONSTRAINT IF EXISTS "CompanyDistributorConnection_distinct_orgs_chk",
  ADD CONSTRAINT "CompanyDistributorConnection_distinct_orgs_chk" CHECK (
    "companyId" <> "distributorId"
  );

-- StockTransfer source and destination warehouses must differ
ALTER TABLE "StockTransfer"
  DROP CONSTRAINT IF EXISTS "StockTransfer_distinct_warehouses_chk",
  ADD CONSTRAINT "StockTransfer_distinct_warehouses_chk" CHECK (
    "fromWarehouseId" <> "toWarehouseId"
  );

-- UserInvitation type vs role compatibility
ALTER TABLE "UserInvitation"
  DROP CONSTRAINT IF EXISTS "UserInvitation_type_role_chk",
  ADD CONSTRAINT "UserInvitation_type_role_chk" CHECK (
    ("invitationType" = 'SALESMAN' AND "role" = 'SALESMAN')
    OR ("invitationType" = 'EMPLOYEE' AND "role" IN ('COMPANY_EMPLOYEE', 'DISTRIBUTOR_EMPLOYEE'))
    OR ("invitationType" = 'SPONSORED_DISTRIBUTOR' AND "role" = 'DISTRIBUTOR_ADMIN')
  );

-- ----------------------------------------------------------------------------
-- 3. CROSS-TABLE INTEGRITY TRIGGERS
-- ----------------------------------------------------------------------------

-- 3a. Enforce User.role compatibility with Organization.type
CREATE OR REPLACE FUNCTION enforce_user_role_org_type()
RETURNS TRIGGER AS $$
DECLARE
  v_org_type "OrganizationType";
BEGIN
  IF NEW."role" = 'PLATFORM_ADMIN' THEN
    RETURN NEW;
  END IF;

  SELECT "type" INTO v_org_type
  FROM "Organization"
  WHERE "id" = NEW."organizationId";

  IF v_org_type IS NULL THEN
    RAISE EXCEPTION 'Organization % not found for user %', NEW."organizationId", NEW."id";
  END IF;

  IF NEW."role" IN ('COMPANY_ADMIN', 'COMPANY_EMPLOYEE') AND v_org_type <> 'COMPANY' THEN
    RAISE EXCEPTION 'Role % requires a COMPANY organization', NEW."role";
  END IF;

  IF NEW."role" IN ('DISTRIBUTOR_ADMIN', 'DISTRIBUTOR_EMPLOYEE', 'SALESMAN') AND v_org_type <> 'DISTRIBUTOR' THEN
    RAISE EXCEPTION 'Role % requires a DISTRIBUTOR organization', NEW."role";
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_user_role_org_type" ON "User";
CREATE TRIGGER "trg_user_role_org_type"
BEFORE INSERT OR UPDATE OF "role", "organizationId" ON "User"
FOR EACH ROW EXECUTE FUNCTION enforce_user_role_org_type();

-- 3b. Enforce PurchaseOrderLine.variantOrganizationId matches PO source and active sharing
CREATE OR REPLACE FUNCTION enforce_po_line_source_variant()
RETURNS TRIGGER AS $$
DECLARE
  v_seller_org_id UUID;
  v_buyer_org_id UUID;
  v_ext_supplier_id UUID;
  v_connection_id UUID;
  v_product_id UUID;
  v_conn_status "ConnectionStatus";
  v_share_exists BOOLEAN;
BEGIN
  SELECT "sellerOrganizationId", "buyerOrganizationId", "externalSupplierId", "connectionId"
  INTO v_seller_org_id, v_buyer_org_id, v_ext_supplier_id, v_connection_id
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
  ELSIF v_ext_supplier_id IS NOT NULL THEN
    IF NEW."variantOrganizationId" <> v_buyer_org_id THEN
      RAISE EXCEPTION 'External supplier PO line variantOrganizationId (%) must match buyerOrganizationId (%)',
        NEW."variantOrganizationId", v_buyer_org_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_po_line_source_variant" ON "PurchaseOrderLine";
CREATE TRIGGER "trg_po_line_source_variant"
BEFORE INSERT OR UPDATE OF "purchaseOrderId", "variantOrganizationId", "variantId" ON "PurchaseOrderLine"
FOR EACH ROW EXECUTE FUNCTION enforce_po_line_source_variant();

-- 3b-bis. Enforce Dispatch and DispatchLine authorization at dispatch time
CREATE OR REPLACE FUNCTION enforce_dispatch_authorization()
RETURNS TRIGGER AS $$
DECLARE
  v_conn_status "ConnectionStatus";
  v_conn_company_id UUID;
  v_conn_distributor_id UUID;
  v_active_conn_id UUID;
BEGIN
  IF NEW."status" = 'CANCELLED' THEN
    RETURN NEW;
  END IF;

  IF NEW."connectionId" IS NOT NULL THEN
    SELECT "status", "companyId", "distributorId"
    INTO v_conn_status, v_conn_company_id, v_conn_distributor_id
    FROM "CompanyDistributorConnection"
    WHERE "id" = NEW."connectionId";

    IF v_conn_company_id IS DISTINCT FROM NEW."senderOrganizationId"
       OR v_conn_distributor_id IS DISTINCT FROM NEW."receiverOrganizationId" THEN
      RAISE EXCEPTION 'Dispatch connectionId % does not match sender % and receiver %',
        NEW."connectionId", NEW."senderOrganizationId", NEW."receiverOrganizationId";
    END IF;

    IF v_conn_status <> 'ACTIVE' THEN
      RAISE EXCEPTION 'Dispatch connectionId % must be ACTIVE (current status: %)',
        NEW."connectionId", v_conn_status;
    END IF;
  ELSE
    SELECT "id" INTO v_active_conn_id
    FROM "CompanyDistributorConnection"
    WHERE "companyId" = NEW."senderOrganizationId"
      AND "distributorId" = NEW."receiverOrganizationId"
      AND "status" = 'ACTIVE'
    LIMIT 1;

    IF v_active_conn_id IS NULL THEN
      RAISE EXCEPTION 'No ACTIVE CompanyDistributorConnection between company % and distributor %',
        NEW."senderOrganizationId", NEW."receiverOrganizationId";
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_dispatch_authorization" ON "Dispatch";
CREATE TRIGGER "trg_dispatch_authorization"
BEFORE INSERT OR UPDATE OF "senderOrganizationId", "receiverOrganizationId", "connectionId"
ON "Dispatch"
FOR EACH ROW EXECUTE FUNCTION enforce_dispatch_authorization();

CREATE OR REPLACE FUNCTION enforce_dispatch_line_authorization()
RETURNS TRIGGER AS $$
DECLARE
  v_dispatch_status "DispatchStatus";
  v_sender_id UUID;
  v_receiver_id UUID;
  v_conn_id UUID;
  v_product_id UUID;
  v_share_exists BOOLEAN;
BEGIN
  SELECT "status", "senderOrganizationId", "receiverOrganizationId", "connectionId"
  INTO v_dispatch_status, v_sender_id, v_receiver_id, v_conn_id
  FROM "Dispatch"
  WHERE "id" = NEW."dispatchId";

  IF v_dispatch_status IS NULL THEN
    RAISE EXCEPTION 'Dispatch % not found for DispatchLine', NEW."dispatchId";
  END IF;

  IF v_dispatch_status = 'CANCELLED' THEN
    RETURN NEW;
  END IF;

  IF v_conn_id IS NULL THEN
    SELECT "id" INTO v_conn_id
    FROM "CompanyDistributorConnection"
    WHERE "companyId" = v_sender_id
      AND "distributorId" = v_receiver_id
      AND "status" = 'ACTIVE'
    LIMIT 1;
  ELSE
    SELECT "id" INTO v_conn_id
    FROM "CompanyDistributorConnection"
    WHERE "id" = v_conn_id
      AND "companyId" = v_sender_id
      AND "distributorId" = v_receiver_id
      AND "status" = 'ACTIVE';
  END IF;

  IF v_conn_id IS NULL THEN
    RAISE EXCEPTION 'No ACTIVE CompanyDistributorConnection for Dispatch % between company % and distributor %',
      NEW."dispatchId", v_sender_id, v_receiver_id;
  END IF;

  SELECT "productId" INTO v_product_id
  FROM "ProductVariant"
  WHERE "id" = NEW."variantId" AND "organizationId" = NEW."senderOrganizationId";

  SELECT EXISTS (
    SELECT 1 FROM "ProductShare" ps
    WHERE ps."connectionId" = v_conn_id
      AND ps."isActive" = TRUE
      AND ps."productId" = v_product_id
      AND (ps."variantId" = NEW."variantId" OR ps."variantId" IS NULL)
  ) INTO v_share_exists;

  IF NOT v_share_exists THEN
    RAISE EXCEPTION 'Company variant % is not actively shared on connection % for Dispatch %',
      NEW."variantId", v_conn_id, NEW."dispatchId";
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_dispatch_line_authorization" ON "DispatchLine";
CREATE TRIGGER "trg_dispatch_line_authorization"
BEFORE INSERT OR UPDATE OF "dispatchId", "senderOrganizationId", "variantId"
ON "DispatchLine"
FOR EACH ROW EXECUTE FUNCTION enforce_dispatch_line_authorization();

-- 3c. Enforce GoodsReceiptLine dispatch alignment and authorization (preserving in-transit receipts)
CREATE OR REPLACE FUNCTION enforce_grn_line_mapping_authorization()
RETURNS TRIGGER AS $$
DECLARE
  v_grn_dispatch_id UUID;
  v_dl_dispatch_id UUID;
  v_dispatch_status "DispatchStatus";
  v_dispatch_conn_id UUID;
  v_dispatched_at TIMESTAMP(3);
  v_link_active BOOLEAN;
  v_link_created_at TIMESTAMP(3);
  v_conn_id UUID;
  v_product_id UUID;
  v_share_exists BOOLEAN;
  v_in_transit BOOLEAN;
BEGIN
  IF NEW."dispatchLineId" IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT "dispatchId" INTO v_grn_dispatch_id
  FROM "GoodsReceipt"
  WHERE "id" = NEW."goodsReceiptId";

  SELECT "dispatchId" INTO v_dl_dispatch_id
  FROM "DispatchLine"
  WHERE "id" = NEW."dispatchLineId";

  IF v_grn_dispatch_id IS NULL OR v_dl_dispatch_id IS DISTINCT FROM v_grn_dispatch_id THEN
    RAISE EXCEPTION 'GoodsReceiptLine dispatchLineId % does not belong to GoodsReceipt dispatchId %',
      NEW."dispatchLineId", v_grn_dispatch_id;
  END IF;

  SELECT "status", "connectionId", "dispatchedAt"
  INTO v_dispatch_status, v_dispatch_conn_id, v_dispatched_at
  FROM "Dispatch"
  WHERE "id" = v_grn_dispatch_id;

  IF v_dispatch_status = 'CANCELLED' THEN
    RAISE EXCEPTION 'Cannot receive GoodsReceiptLine against CANCELLED Dispatch %', v_grn_dispatch_id;
  END IF;

  v_in_transit := v_dispatch_status IN ('IN_TRANSIT', 'PARTIALLY_RECEIVED');

  SELECT "isActive", "createdAt"
  INTO v_link_active, v_link_created_at
  FROM "DistributorProductLink"
  WHERE "id" = NEW."distributorProductLinkId";

  IF v_link_active IS NOT TRUE
     AND NOT (v_in_transit AND v_link_created_at IS NOT NULL AND v_link_created_at <= v_dispatched_at) THEN
    RAISE EXCEPTION 'DistributorProductLink % must be active (or existed before dispatch %)',
      NEW."distributorProductLinkId", v_grn_dispatch_id;
  END IF;

  -- Prefer active connection; for already-dispatched in-transit goods, allow connection that was active at dispatchedAt
  SELECT "id" INTO v_conn_id
  FROM "CompanyDistributorConnection"
  WHERE "companyId" = NEW."senderOrganizationId"
    AND "distributorId" = NEW."receiverOrganizationId"
    AND (v_dispatch_conn_id IS NULL OR "id" = v_dispatch_conn_id)
    AND (
      "status" = 'ACTIVE'
      OR (
        v_in_transit
        AND "status" IN ('SUSPENDED', 'TERMINATED')
        AND "connectedAt" IS NOT NULL
        AND "connectedAt" <= v_dispatched_at
        AND ("terminatedAt" IS NULL OR "terminatedAt" >= v_dispatched_at)
      )
    )
  ORDER BY ("status" = 'ACTIVE') DESC, "connectedAt" DESC
  LIMIT 1;

  IF v_conn_id IS NULL THEN
    RAISE EXCEPTION 'No valid CompanyDistributorConnection between company % and distributor % for Dispatch %',
      NEW."senderOrganizationId", NEW."receiverOrganizationId", v_grn_dispatch_id;
  END IF;

  SELECT "productId" INTO v_product_id
  FROM "ProductVariant"
  WHERE "id" = NEW."companyVariantId" AND "organizationId" = NEW."senderOrganizationId";

  SELECT EXISTS (
    SELECT 1 FROM "ProductShare" ps
    WHERE ps."connectionId" = v_conn_id
      AND ps."productId" = v_product_id
      AND (ps."variantId" = NEW."companyVariantId" OR ps."variantId" IS NULL)
      AND (
        ps."isActive" = TRUE
        OR (
          v_in_transit
          AND ps."sharedAt" <= v_dispatched_at
          AND (ps."revokedAt" IS NULL OR ps."revokedAt" >= v_dispatched_at)
        )
      )
  ) INTO v_share_exists;

  IF NOT v_share_exists THEN
    RAISE EXCEPTION 'Company variant % was not validly shared on connection % for Dispatch %',
      NEW."companyVariantId", v_conn_id, v_grn_dispatch_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_grn_line_mapping_authorization" ON "GoodsReceiptLine";
CREATE TRIGGER "trg_grn_line_mapping_authorization"
BEFORE INSERT OR UPDATE OF "goodsReceiptId", "dispatchLineId", "distributorProductLinkId", "senderOrganizationId", "companyVariantId", "variantId"
ON "GoodsReceiptLine"
FOR EACH ROW EXECUTE FUNCTION enforce_grn_line_mapping_authorization();

-- 3d. Prevent reversing a REVERSAL StockMovement
CREATE OR REPLACE FUNCTION enforce_stock_movement_reversal_guard()
RETURNS TRIGGER AS $$
DECLARE
  v_target_type "StockMovementType";
  v_target_org UUID;
BEGIN
  IF NEW."reversesMovementId" IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT "movementType", "organizationId"
  INTO v_target_type, v_target_org
  FROM "StockMovement"
  WHERE "id" = NEW."reversesMovementId";

  IF v_target_type = 'REVERSAL' THEN
    RAISE EXCEPTION 'Cannot reverse a REVERSAL stock movement (%)', NEW."reversesMovementId";
  END IF;

  IF v_target_org IS DISTINCT FROM NEW."organizationId" THEN
    RAISE EXCEPTION 'Reversal movement organizationId (%) must match target movement organizationId (%)',
      NEW."organizationId", v_target_org;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_stock_movement_reversal_guard" ON "StockMovement";
CREATE TRIGGER "trg_stock_movement_reversal_guard"
BEFORE INSERT OR UPDATE OF "reversesMovementId" ON "StockMovement"
FOR EACH ROW EXECUTE FUNCTION enforce_stock_movement_reversal_guard();

-- 3e. Enforce DispatchLine.purchaseOrderId matches Dispatch.purchaseOrderId
CREATE OR REPLACE FUNCTION enforce_dispatch_line_po_match()
RETURNS TRIGGER AS $$
DECLARE
  v_dispatch_po_id UUID;
BEGIN
  SELECT "purchaseOrderId" INTO v_dispatch_po_id
  FROM "Dispatch"
  WHERE "id" = NEW."dispatchId";

  IF NEW."purchaseOrderId" IS DISTINCT FROM v_dispatch_po_id THEN
    RAISE EXCEPTION 'DispatchLine purchaseOrderId (%) must match Dispatch purchaseOrderId (%)',
      NEW."purchaseOrderId", v_dispatch_po_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_dispatch_line_po_match" ON "DispatchLine";
CREATE TRIGGER "trg_dispatch_line_po_match"
BEFORE INSERT OR UPDATE OF "dispatchId", "purchaseOrderId" ON "DispatchLine"
FOR EACH ROW EXECUTE FUNCTION enforce_dispatch_line_po_match();

-- 3f. Enforce CompanyDistributorConnection org types and requesting/approving user org membership
CREATE OR REPLACE FUNCTION enforce_connection_org_roles_and_users()
RETURNS TRIGGER AS $$
DECLARE
  v_company_type "OrganizationType";
  v_distributor_type "OrganizationType";
  v_req_org_id UUID;
  v_app_org_id UUID;
BEGIN
  SELECT "type" INTO v_company_type FROM "Organization" WHERE "id" = NEW."companyId";
  IF v_company_type IS DISTINCT FROM 'COMPANY' THEN
    RAISE EXCEPTION 'Connection companyId % must be a COMPANY organization', NEW."companyId";
  END IF;

  SELECT "type" INTO v_distributor_type FROM "Organization" WHERE "id" = NEW."distributorId";
  IF v_distributor_type IS DISTINCT FROM 'DISTRIBUTOR' THEN
    RAISE EXCEPTION 'Connection distributorId % must be a DISTRIBUTOR organization', NEW."distributorId";
  END IF;

  SELECT "organizationId" INTO v_req_org_id FROM "User" WHERE "id" = NEW."requestedByUserId";
  IF NEW."initiatedBy" = 'COMPANY' AND v_req_org_id IS DISTINCT FROM NEW."companyId" THEN
    RAISE EXCEPTION 'COMPANY-initiated connection requestedByUserId % must belong to companyId %',
      NEW."requestedByUserId", NEW."companyId";
  ELSIF NEW."initiatedBy" = 'DISTRIBUTOR' AND v_req_org_id IS DISTINCT FROM NEW."distributorId" THEN
    RAISE EXCEPTION 'DISTRIBUTOR-initiated connection requestedByUserId % must belong to distributorId %',
      NEW."requestedByUserId", NEW."distributorId";
  END IF;

  IF NEW."approvedByUserId" IS NOT NULL THEN
    SELECT "organizationId" INTO v_app_org_id FROM "User" WHERE "id" = NEW."approvedByUserId";
    IF NEW."initiatedBy" = 'COMPANY' AND v_app_org_id IS DISTINCT FROM NEW."distributorId" THEN
      RAISE EXCEPTION 'COMPANY-initiated connection approvedByUserId % must belong to distributorId %',
        NEW."approvedByUserId", NEW."distributorId";
    ELSIF NEW."initiatedBy" = 'DISTRIBUTOR' AND v_app_org_id IS DISTINCT FROM NEW."companyId" THEN
      RAISE EXCEPTION 'DISTRIBUTOR-initiated connection approvedByUserId % must belong to companyId %',
        NEW."approvedByUserId", NEW."companyId";
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_connection_org_roles_and_users" ON "CompanyDistributorConnection";
CREATE TRIGGER "trg_connection_org_roles_and_users"
BEFORE INSERT OR UPDATE OF "companyId", "distributorId", "initiatedBy", "requestedByUserId", "approvedByUserId"
ON "CompanyDistributorConnection"
FOR EACH ROW EXECUTE FUNCTION enforce_connection_org_roles_and_users();

-- 3g. Enforce DistributorSponsorship org types (DISTRIBUTOR vs COMPANY)
CREATE OR REPLACE FUNCTION enforce_sponsorship_org_types()
RETURNS TRIGGER AS $$
DECLARE
  v_dist_type "OrganizationType";
  v_comp_type "OrganizationType";
BEGIN
  SELECT "type" INTO v_dist_type FROM "Organization" WHERE "id" = NEW."distributorId";
  IF v_dist_type IS DISTINCT FROM 'DISTRIBUTOR' THEN
    RAISE EXCEPTION 'DistributorSponsorship distributorId % must be a DISTRIBUTOR organization', NEW."distributorId";
  END IF;

  SELECT "type" INTO v_comp_type FROM "Organization" WHERE "id" = NEW."companyId";
  IF v_comp_type IS DISTINCT FROM 'COMPANY' THEN
    RAISE EXCEPTION 'DistributorSponsorship companyId % must be a COMPANY organization', NEW."companyId";
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_sponsorship_org_types" ON "DistributorSponsorship";
CREATE TRIGGER "trg_sponsorship_org_types"
BEFORE INSERT OR UPDATE OF "distributorId", "companyId" ON "DistributorSponsorship"
FOR EACH ROW EXECUTE FUNCTION enforce_sponsorship_org_types();

-- 3h. Enforce SalesmanProfile references a user with role = SALESMAN
CREATE OR REPLACE FUNCTION enforce_salesman_profile_role()
RETURNS TRIGGER AS $$
DECLARE
  v_user_role "UserRole";
BEGIN
  SELECT "role" INTO v_user_role FROM "User" WHERE "id" = NEW."userId";
  IF v_user_role IS DISTINCT FROM 'SALESMAN' THEN
    RAISE EXCEPTION 'SalesmanProfile userId % must have role SALESMAN (got %)', NEW."userId", v_user_role;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_salesman_profile_role" ON "SalesmanProfile";
CREATE TRIGGER "trg_salesman_profile_role"
BEFORE INSERT OR UPDATE OF "userId" ON "SalesmanProfile"
FOR EACH ROW EXECUTE FUNCTION enforce_salesman_profile_role();

-- 3i. Enforce StockMovement dispatchId / purchaseOrderId belong to a participating organization
CREATE OR REPLACE FUNCTION enforce_stock_movement_ref_orgs()
RETURNS TRIGGER AS $$
DECLARE
  v_sender_org UUID;
  v_receiver_org UUID;
  v_buyer_org UUID;
  v_seller_org UUID;
BEGIN
  IF NEW."dispatchId" IS NOT NULL THEN
    SELECT "senderOrganizationId", "receiverOrganizationId"
    INTO v_sender_org, v_receiver_org
    FROM "Dispatch"
    WHERE "id" = NEW."dispatchId";

    IF NEW."organizationId" IS DISTINCT FROM v_sender_org AND NEW."organizationId" IS DISTINCT FROM v_receiver_org THEN
      RAISE EXCEPTION 'StockMovement organizationId % does not match Dispatch % sender (%) or receiver (%)',
        NEW."organizationId", NEW."dispatchId", v_sender_org, v_receiver_org;
    END IF;
  END IF;

  IF NEW."purchaseOrderId" IS NOT NULL THEN
    SELECT "buyerOrganizationId", "sellerOrganizationId"
    INTO v_buyer_org, v_seller_org
    FROM "PurchaseOrder"
    WHERE "id" = NEW."purchaseOrderId";

    IF NEW."organizationId" IS DISTINCT FROM v_buyer_org AND NEW."organizationId" IS DISTINCT FROM v_seller_org THEN
      RAISE EXCEPTION 'StockMovement organizationId % does not match PurchaseOrder % buyer (%) or seller (%)',
        NEW."organizationId", NEW."purchaseOrderId", v_buyer_org, v_seller_org;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_stock_movement_ref_orgs" ON "StockMovement";
CREATE TRIGGER "trg_stock_movement_ref_orgs"
BEFORE INSERT OR UPDATE OF "organizationId", "dispatchId", "purchaseOrderId" ON "StockMovement"
FOR EACH ROW EXECUTE FUNCTION enforce_stock_movement_ref_orgs();

-- 3j. Enforce Notification.userId belongs to Notification.organizationId when organizationId is set
CREATE OR REPLACE FUNCTION enforce_notification_user_org()
RETURNS TRIGGER AS $$
DECLARE
  v_user_org UUID;
BEGIN
  IF NEW."organizationId" IS NOT NULL THEN
    SELECT "organizationId" INTO v_user_org FROM "User" WHERE "id" = NEW."userId";
    IF v_user_org IS DISTINCT FROM NEW."organizationId" THEN
      RAISE EXCEPTION 'Notification userId % org (%) does not match Notification organizationId (%)',
        NEW."userId", v_user_org, NEW."organizationId";
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_notification_user_org" ON "Notification";
CREATE TRIGGER "trg_notification_user_org"
BEFORE INSERT OR UPDATE OF "organizationId", "userId" ON "Notification"
FOR EACH ROW EXECUTE FUNCTION enforce_notification_user_org();

-- 3k. Enforce AuditLog.actorUserId belongs to AuditLog.organizationId (or is PLATFORM_ADMIN)
CREATE OR REPLACE FUNCTION enforce_audit_log_actor_org()
RETURNS TRIGGER AS $$
DECLARE
  v_actor_org UUID;
  v_actor_role "UserRole";
BEGIN
  IF NEW."organizationId" IS NOT NULL AND NEW."actorUserId" IS NOT NULL THEN
    SELECT "organizationId", "role" INTO v_actor_org, v_actor_role FROM "User" WHERE "id" = NEW."actorUserId";
    IF v_actor_role IS DISTINCT FROM 'PLATFORM_ADMIN' AND v_actor_org IS DISTINCT FROM NEW."organizationId" THEN
      RAISE EXCEPTION 'AuditLog actorUserId % org (%) does not match AuditLog organizationId (%)',
        NEW."actorUserId", v_actor_org, NEW."organizationId";
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_audit_log_actor_org" ON "AuditLog";
CREATE TRIGGER "trg_audit_log_actor_org"
BEFORE INSERT OR UPDATE OF "organizationId", "actorUserId" ON "AuditLog"
FOR EACH ROW EXECUTE FUNCTION enforce_audit_log_actor_org();

-- 3l. Enforce PurchaseOrder.approvedById belongs to sellerOrganizationId (connected PO) or buyerOrganizationId (external PO)
CREATE OR REPLACE FUNCTION enforce_po_approved_by_org()
RETURNS TRIGGER AS $$
DECLARE
  v_approver_org UUID;
  v_expected_org UUID;
BEGIN
  IF NEW."approvedById" IS NOT NULL THEN
    v_expected_org := COALESCE(NEW."sellerOrganizationId", NEW."buyerOrganizationId");
    SELECT "organizationId" INTO v_approver_org FROM "User" WHERE "id" = NEW."approvedById";
    IF v_approver_org IS DISTINCT FROM v_expected_org THEN
      RAISE EXCEPTION 'PurchaseOrder approvedById % org (%) must match expected organization (%)',
        NEW."approvedById", v_approver_org, v_expected_org;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_po_approved_by_org" ON "PurchaseOrder";
CREATE TRIGGER "trg_po_approved_by_org"
BEFORE INSERT OR UPDATE OF "approvedById", "sellerOrganizationId", "buyerOrganizationId" ON "PurchaseOrder"
FOR EACH ROW EXECUTE FUNCTION enforce_po_approved_by_org();

-- 3m. RetailerOrder.salesmanId must reference a User with role = 'SALESMAN'.
CREATE OR REPLACE FUNCTION enforce_retailer_order_salesman_role()
RETURNS TRIGGER AS $$
DECLARE
  v_user_role TEXT;
BEGIN
  SELECT "role"::text INTO v_user_role
  FROM "User"
  WHERE "id" = NEW."salesmanId"
    AND "organizationId" = NEW."organizationId";

  IF v_user_role IS NULL OR v_user_role <> 'SALESMAN' THEN
    RAISE EXCEPTION 'RetailerOrder salesmanId (%) must belong to organization % and have role SALESMAN (got: %)',
      NEW."salesmanId", NEW."organizationId", v_user_role;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS "trg_retailer_order_salesman_role" ON "RetailerOrder";
CREATE TRIGGER "trg_retailer_order_salesman_role"
BEFORE INSERT OR UPDATE OF "salesmanId", "organizationId" ON "RetailerOrder"
FOR EACH ROW EXECUTE FUNCTION enforce_retailer_order_salesman_role();
