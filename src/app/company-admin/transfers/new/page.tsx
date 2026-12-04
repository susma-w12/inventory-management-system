import { redirect } from "next/navigation";
import { requireCompanyAdminContext } from "@/lib/company-admin/warehouses";
import { getNewTransferWorkbenchData } from "@/lib/company-admin/transfers";
import { NewTransferClient } from "@/components/company-admin/transfers/NewTransferClient";

export const dynamic = "force-dynamic";

export default async function CreateDispatchWorkbenchPage() {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    redirect("/login");
  }

  const initialData = await getNewTransferWorkbenchData(auth.organizationId);

  return <NewTransferClient initialData={initialData} />;
}
