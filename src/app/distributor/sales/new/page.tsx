import { CreateInvoiceClient } from "@/components/distributor/sales/CreateInvoiceClient";
import { getCreateInvoiceFormData } from "@/lib/distributor/sales";
import { requireDistributorAdminContext } from "@/lib/distributor/warehouses";

export const dynamic = "force-dynamic";

interface CreateNewInvoicePageProps {
  searchParams: Promise<{ orderId?: string }>;
}

export default async function CreateNewInvoicePage({
  searchParams,
}: CreateNewInvoicePageProps) {
  const auth = await requireDistributorAdminContext();

  if (!auth.ok) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-sm text-rose-800">
        {auth.error}
      </div>
    );
  }

  const resolvedParams = await searchParams;
  const initialData = await getCreateInvoiceFormData(
    auth.organizationId,
    resolvedParams.orderId ?? null,
  );

  return <CreateInvoiceClient initialData={initialData} />;
}
