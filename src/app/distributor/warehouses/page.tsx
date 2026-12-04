import React from "react";
import { requireAuth } from "@/lib/auth/session";
import { listDistributorWarehouses } from "@/lib/distributor/warehouses";
import { DistributorWarehousesClient } from "@/components/distributor/warehouses/DistributorWarehousesClient";

export default async function DistributorWarehousesPage() {
  const user = await requireAuth(["DISTRIBUTOR_ADMIN"]);

  if (
    !user.organizationId ||
    !user.organization ||
    user.organization.type !== "DISTRIBUTOR"
  ) {
    throw new Error("Distributor organization context is required.");
  }

  const warehouses = await listDistributorWarehouses(user.organizationId);

  return (
    <DistributorWarehousesClient
      initialWarehouses={warehouses}
      organizationName={user.organization.name}
    />
  );
}
