import type { AuthUserProfile } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

/**
 * A short fingerprint of the data a portal can show.
 *
 * Each portal asks for it every few seconds. When the fingerprint changes, the
 * page asks the server for fresh data. When it stays the same, the page does
 * nothing. This is one small query instead of a full page render per check.
 */

// Platform admins see all organizations, applications, users and audit logs.
const PLATFORM_ADMIN_VERSION_SQL = `
SELECT md5(concat_ws('|',
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "Organization"),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "OrganizationApplication"),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "User"),
  (SELECT coalesce(max("createdAt")::text, '-') || ':' || count(*) FROM "AuditLog")
)) AS "version"
`;

// Organization users see their own data, the rows of organizations they are
// connected to, and their own notifications. $1 is the organization id and $2
// is the user id.
const ORGANIZATION_VERSION_SQL = `
SELECT md5(concat_ws('|',
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "Organization" WHERE "id" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "OrganizationSettings" WHERE "organizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "User" WHERE "organizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "UserInvitation" WHERE "organizationId" = $1),
  (SELECT coalesce(max("createdAt")::text, '-') || ':' || count(*) FROM "UserWarehouseScope" WHERE "organizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "Category" WHERE "organizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "UnitOfMeasurement" WHERE "organizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "Product" WHERE "organizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "ProductVariant" WHERE "organizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "Batch" WHERE "organizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "Warehouse" WHERE "organizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') FROM "InventoryBalance" WHERE "organizationId" = $1),
  (SELECT coalesce(max("createdAt")::text, '-') FROM "StockMovement" WHERE "organizationId" = $1),
  (SELECT coalesce(max("createdAt")::text, '-') || ':' || count(*) FROM "StockCount" WHERE "organizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "StockAdjustmentRequest" WHERE "organizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "StockTransfer" WHERE "organizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "Beat" WHERE "organizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "SalesmanProfile" WHERE "organizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "Retailer" WHERE "organizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "RetailerOrder"
    WHERE "organizationId" = $1
       OR "organizationId" IN (SELECT "distributorId" FROM "CompanyDistributorConnection" WHERE "companyId" = $1)),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "Invoice"
    WHERE "organizationId" = $1
       OR "organizationId" IN (SELECT "distributorId" FROM "CompanyDistributorConnection" WHERE "companyId" = $1)),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "CompanyDistributorConnection"
    WHERE "companyId" = $1 OR "distributorId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "ProductShare"
    WHERE "companyId" = $1 OR "distributorId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "DistributorProductLink"
    WHERE "companyId" = $1 OR "distributorId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "PurchaseOrder"
    WHERE "buyerOrganizationId" = $1 OR "sellerOrganizationId" = $1),
  (SELECT count(*) FROM "PurchaseOrderLine"
    WHERE "buyerOrganizationId" = $1 OR "variantOrganizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "Dispatch"
    WHERE "senderOrganizationId" = $1 OR "receiverOrganizationId" = $1),
  (SELECT coalesce(max("updatedAt")::text, '-') || ':' || count(*) FROM "GoodsReceipt"
    WHERE "receiverOrganizationId" = $1),
  (SELECT coalesce(max("createdAt")::text, '-') || ':' || count(*) FROM "Notification" WHERE "userId" = $2)
)) AS "version"
`;

export async function getLiveVersion(user: AuthUserProfile): Promise<string> {
  if (user.role === "PLATFORM_ADMIN") {
    const rows = await prisma.$queryRawUnsafe<{ version: string }[]>(
      PLATFORM_ADMIN_VERSION_SQL
    );
    return rows[0]?.version ?? "";
  }

  if (!user.organizationId) return "";

  const rows = await prisma.$queryRawUnsafe<{ version: string }[]>(
    ORGANIZATION_VERSION_SQL,
    user.organizationId,
    user.id
  );
  return rows[0]?.version ?? "";
}
