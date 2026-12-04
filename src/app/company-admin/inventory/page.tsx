import { redirect } from "next/navigation";
import {
  getCompanyInventoryPageData,
  requireCompanyAdminContext,
} from "@/lib/company-admin/inventory";
import { InventoryClient } from "@/components/company-admin/inventory/InventoryClient";

export const dynamic = "force-dynamic";

export default async function InventoryLedgerPage() {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    redirect("/login");
  }

  const initialData = await getCompanyInventoryPageData(auth.organizationId);

  return <InventoryClient initialData={initialData} />;
}
