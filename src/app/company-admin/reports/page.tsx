import { CompanyReportsClient } from "@/components/company-admin/reports/CompanyReportsClient";
import { getCompanyAdminReportsData } from "@/lib/company-admin/dashboard";
import { requireCompanyAdminContext } from "@/lib/company-admin/warehouses";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const auth = await requireCompanyAdminContext();

  if (!auth.ok) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-sm text-rose-800">
        {auth.error}
      </div>
    );
  }

  const data = await getCompanyAdminReportsData(auth.organizationId);

  return (
    <CompanyReportsClient
      performanceData={data.distributorPerformance}
      expiryRiskData={data.expiryRiskItems}
    />
  );
}
