import { redirect } from "next/navigation";
import { requireCompanyAdminContext } from "@/lib/company-admin/warehouses";
import { getCompanyTransfersPageData } from "@/lib/company-admin/transfers";
import { TransfersClient } from "@/components/company-admin/transfers/TransfersClient";

export const dynamic = "force-dynamic";

export default async function TransfersPage() {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    redirect("/login");
  }

  const initialData = await getCompanyTransfersPageData(auth.organizationId);

  return <TransfersClient initialData={initialData} />;
}
