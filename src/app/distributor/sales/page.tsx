import { SalesLedgerClient } from "@/components/distributor/sales/SalesLedgerClient";
import { listDistributorSalesData } from "@/lib/distributor/sales";
import { requireDistributorAdminContext } from "@/lib/distributor/warehouses";

export const dynamic = "force-dynamic";

export default async function DistributorSalesPage() {
  const auth = await requireDistributorAdminContext();

  if (!auth.ok) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-sm text-rose-800">
        {auth.error}
      </div>
    );
  }

  const data = await listDistributorSalesData(auth.organizationId);

  return <SalesLedgerClient initialData={data} />;
}
