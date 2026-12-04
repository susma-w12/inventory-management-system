import { requireDistributorEcosystemContext } from "@/lib/distributor/context";
import { getDistributorOrdersPageData } from "@/lib/distributor/orders";
import { OrdersClient } from "./OrdersClient";

export const dynamic = "force-dynamic";

export default async function DistributorOrdersPage() {
  const ctx = await requireDistributorEcosystemContext();

  if (!ctx.ok) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-sm">
        {ctx.error}
      </div>
    );
  }

  const data = await getDistributorOrdersPageData(ctx.data);

  return <OrdersClient initialData={data} />;
}
