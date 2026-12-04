import { redirect } from "next/navigation";
import { requireCompanyAdminContext } from "@/lib/company-admin/warehouses";
import { getCompanyOrdersPageData } from "@/lib/company-admin/orders";
import { OrdersClient } from "@/components/company-admin/orders/OrdersClient";

export const dynamic = "force-dynamic";

export default async function DistributorOrdersPage() {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    redirect("/login");
  }

  const initialData = await getCompanyOrdersPageData(auth.organizationId);

  return <OrdersClient initialData={initialData} />;
}
