import React from "react";
import { requireAuth } from "@/lib/auth/session";
import { listCompanyDistributors } from "@/lib/company-admin/distributors";
import { listCompanyDistributorInvitations } from "@/lib/company-admin/invitations";
import { DistributorsClient } from "@/components/company-admin/distributors/DistributorsClient";

export const dynamic = "force-dynamic";

export default async function DistributorsPage() {
  const user = await requireAuth(["COMPANY_ADMIN"]);

  if (!user.organizationId) {
    return (
      <div className="p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          Your account is not associated with an active company organization.
        </div>
      </div>
    );
  }

  let initialDistributors: Awaited<ReturnType<typeof listCompanyDistributors>> = [];
  let initialInvitations: Awaited<
    ReturnType<typeof listCompanyDistributorInvitations>
  > = [];
  let initialError: string | null = null;

  try {
    [initialDistributors, initialInvitations] = await Promise.all([
      listCompanyDistributors(user.organizationId),
      listCompanyDistributorInvitations(user.organizationId),
    ]);
  } catch (error) {
    console.error("[DistributorsPage] Failed to load distributors:", error);
    initialError = "Failed to load distributor connections. Please try refreshing.";
  }

  return (
    <DistributorsClient
      initialDistributors={initialDistributors}
      initialInvitations={initialInvitations}
      initialError={initialError}
    />
  );
}
