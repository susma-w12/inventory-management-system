import React from "react";
import { requireAuth } from "@/lib/auth/session";
import { listSalesmanAssignedRetailersAndBeats } from "@/lib/salesman/retailers";
import { SalesmanRetailersClient } from "@/components/salesman/SalesmanRetailersClient";

export const dynamic = "force-dynamic";

export default async function SalesmanRetailersPage() {
  const user = await requireAuth(["SALESMAN"]);
  const portalData = await listSalesmanAssignedRetailersAndBeats(user);

  return <SalesmanRetailersClient initialData={portalData} />;
}
