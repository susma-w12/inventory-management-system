import React from "react";
import { requireAuth } from "@/lib/auth/session";
import { listDistributorSalesmenData } from "@/lib/distributor/salesmen";
import { DistributorSalesmenClient } from "@/components/distributor/salesmen/DistributorSalesmenClient";

export const dynamic = "force-dynamic";

export default async function DistributorSalesmenPage() {
  const user = await requireAuth(["DISTRIBUTOR_ADMIN"]);

  if (
    !user.organizationId ||
    !user.organization ||
    user.organization.type !== "DISTRIBUTOR"
  ) {
    throw new Error("Distributor organization context is required.");
  }

  const initialData = await listDistributorSalesmenData(user.organizationId);

  return <DistributorSalesmenClient initialData={initialData} />;
}
