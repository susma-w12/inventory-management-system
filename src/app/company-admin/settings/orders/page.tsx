import { OrdersSettingsSection } from "@/components/company-admin/settings/OrdersSettingsSection";
import { getCompanySettingsForOrg } from "@/lib/company-admin/settings";
import { requireCompanyAdminContext } from "@/lib/company-admin/warehouses";

export const dynamic = "force-dynamic";

export default async function CompanyOrdersSettingsPage() {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-sm text-rose-800">
        {auth.error}
      </div>
    );
  }

  const initialData = await getCompanySettingsForOrg(auth.organizationId);

  return (
    <OrdersSettingsSection
      initialData={initialData}
      canEdit={auth.user.role === "COMPANY_ADMIN"}
    />
  );
}
