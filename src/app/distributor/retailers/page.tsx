import React from "react";
import { requireAuth } from "@/lib/auth/session";
import { listDistributorRetailersData } from "@/lib/distributor/retailers";
import { DistributorRetailersClient } from "@/components/distributor/retailers/DistributorRetailersClient";

export const dynamic = "force-dynamic";

export default async function DistributorRetailersPage() {
  const user = await requireAuth(["DISTRIBUTOR_ADMIN"]);

  if (
    !user.organizationId ||
    !user.organization ||
    user.organization.type !== "DISTRIBUTOR"
  ) {
    throw new Error("Distributor organization context is required.");
  }

  const initialData = await listDistributorRetailersData(user.organizationId);

  return <DistributorRetailersClient initialData={initialData} />;
}
