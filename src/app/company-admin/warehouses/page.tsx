import { redirect } from "next/navigation";
import { WarehousesClient } from "@/components/company-admin/warehouses/WarehousesClient";
import { requireAuth } from "@/lib/auth/session";
import { listCompanyWarehouses } from "@/lib/company-admin/warehouses";

export default async function WarehousesPage() {
  const user = await requireAuth(["COMPANY_ADMIN"]);

  if (!user.organizationId || user.organization?.type !== "COMPANY") {
    redirect("/pending-approval");
  }

  const warehouses = await listCompanyWarehouses(user.organizationId);

  return <WarehousesClient initialWarehouses={warehouses} />;
}
