-- Phase 6: Remove legacy ProductShare checks from PurchaseOrderLine & DispatchLine triggers.
-- In NEXORA, every ACTIVE Product & ACTIVE ProductVariant belonging to the sponsoring company
-- is automatically available to its ACTIVE distributors without manual ProductShare rows.

CREATE OR REPLACE FUNCTION enforce_po_line_source_variant()
RETURNS TRIGGER AS $$
DECLARE
  v_seller_org_id UUID;
  v_connection_id UUID;
  v_conn_status "ConnectionStatus";
  v_variant_active BOOLEAN;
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

    SELECT EXISTS (
      SELECT 1
      FROM "ProductVariant" pv
      JOIN "Product" p ON p."id" = pv."productId" AND p."organizationId" = pv."organizationId"
      WHERE pv."id" = NEW."variantId"
        AND pv."organizationId" = v_seller_org_id
        AND pv."status" = 'ACTIVE'
        AND p."status" = 'ACTIVE'
    ) INTO v_variant_active;

    IF NOT v_variant_active THEN
      RAISE EXCEPTION 'Variant % is inactive or does not belong to sponsoring company %',
        NEW."variantId", v_seller_org_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION enforce_dispatch_line_authorization()
RETURNS TRIGGER AS $$
DECLARE
  v_sender_id UUID;
  v_receiver_id UUID;
  v_conn_id UUID;
  v_dispatch_status "DispatchStatus";
  v_variant_active BOOLEAN;
BEGIN
  SELECT "senderOrganizationId", "receiverOrganizationId", "connectionId", "status"
  INTO v_sender_id, v_receiver_id, v_conn_id, v_dispatch_status
  FROM "Dispatch"
  WHERE "id" = NEW."dispatchId";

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

  SELECT EXISTS (
    SELECT 1
    FROM "ProductVariant" pv
    JOIN "Product" p ON p."id" = pv."productId" AND p."organizationId" = pv."organizationId"
    WHERE pv."id" = NEW."variantId"
      AND pv."organizationId" = NEW."senderOrganizationId"
      AND pv."status" = 'ACTIVE'
      AND p."status" = 'ACTIVE'
  ) INTO v_variant_active;

  IF NOT v_variant_active THEN
    RAISE EXCEPTION 'Company variant % is inactive or does not belong to sender % for Dispatch %',
      NEW."variantId", NEW."senderOrganizationId", NEW."dispatchId";
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
