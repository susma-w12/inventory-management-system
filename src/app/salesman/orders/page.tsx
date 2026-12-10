import React from "react";
import { requireAuth } from "@/lib/auth/session";
import { listSalesmanOrders } from "@/lib/salesman/orders";
import { SalesmanOrdersClient } from "@/components/salesman/SalesmanOrdersClient";

export const dynamic = "force-dynamic";

export default async function SalesmanOrdersPage() {
  const user = await requireAuth(["SALESMAN"]);
  if (!user.organizationId) {
    throw new Error("Unauthorized salesman context.");
  }

  const orders = await listSalesmanOrders(user.id, user.organizationId);

  return <SalesmanOrdersClient orders={orders} />;
}
