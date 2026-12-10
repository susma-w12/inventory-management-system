import { RetailerOrdersClient } from "@/components/distributor/retailer-orders/RetailerOrdersClient";
import { listDistributorRetailerOrders } from "@/lib/distributor/retailer-orders";
import { requireDistributorAdminContext } from "@/lib/distributor/warehouses";

export const dynamic = "force-dynamic";

export default async function RetailerOrdersPage() {
  const auth = await requireDistributorAdminContext();

  if (!auth.ok) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-sm text-rose-800">
        {auth.error}
      </div>
    );
  }

  const orders = await listDistributorRetailerOrders(auth.organizationId);

  return <RetailerOrdersClient initialOrders={orders} />;
}
