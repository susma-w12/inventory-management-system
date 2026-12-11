import { CompanyReportsClient } from "@/components/company-admin/reports/CompanyReportsClient";
import {
  getCompanyReportsSnapshot,
  parseReportRange,
} from "@/lib/company-admin/reports";
import { requireCompanyAdminContext } from "@/lib/company-admin/warehouses";

export const dynamic = "force-dynamic";

interface ReportsPageProps {
  searchParams: Promise<{ range?: string | string[] }>;
}

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const auth = await requireCompanyAdminContext();

  if (!auth.ok) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-sm text-rose-800">
        {auth.error}
      </div>
    );
  }

  const resolvedParams = await searchParams;
  const range = parseReportRange(resolvedParams?.range);
  const snapshot = await getCompanyReportsSnapshot(auth.organizationId, range);

  return <CompanyReportsClient snapshot={snapshot} />;
}
