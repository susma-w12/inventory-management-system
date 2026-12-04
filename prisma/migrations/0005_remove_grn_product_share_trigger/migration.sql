-- Phase 6: Remove legacy ProductShare check from GoodsReceiptLine trigger.
-- Keep all dispatch alignment, connection validity, and DistributorProductLink checks intact.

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
  v_variant_exists BOOLEAN;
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

  SELECT EXISTS (
    SELECT 1
    FROM "ProductVariant" pv
    WHERE pv."id" = NEW."companyVariantId"
      AND pv."organizationId" = NEW."senderOrganizationId"
  ) INTO v_variant_exists;

  IF NOT v_variant_exists THEN
    RAISE EXCEPTION 'Company variant % does not belong to sender % for Dispatch %',
      NEW."companyVariantId", NEW."senderOrganizationId", v_grn_dispatch_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
