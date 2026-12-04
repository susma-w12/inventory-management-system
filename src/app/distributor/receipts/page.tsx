import { requireDistributorEcosystemContext } from "@/lib/distributor/context";
import { getDistributorReceiptsPageData } from "@/lib/distributor/receipts";
import { ReceiptsClient } from "./ReceiptsClient";

export const dynamic = "force-dynamic";

export default async function DistributorReceiptsPage() {
  const ctx = await requireDistributorEcosystemContext();

  if (!ctx.ok) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-sm">
        {ctx.error}
      </div>
    );
  }

  const data = await getDistributorReceiptsPageData(ctx.data);

  return <ReceiptsClient initialData={data} />;
}
