import { requireDistributorEcosystemContext } from "@/lib/distributor/context";
import { getDistributorInventoryPageData } from "@/lib/distributor/inventory";
import { InventoryClient } from "./InventoryClient";

export const dynamic = "force-dynamic";

export default async function DistributorInventoryPage() {
  const ctx = await requireDistributorEcosystemContext();

  if (!ctx.ok) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-sm">
        {ctx.error}
      </div>
    );
  }

  const data = await getDistributorInventoryPageData(ctx.data);

  return <InventoryClient initialData={data} />;
}
