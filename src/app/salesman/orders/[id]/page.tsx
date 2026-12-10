import React from "react";
import { requireAuth } from "@/lib/auth/session";
import { getSalesmanOrderDetails } from "@/lib/salesman/orders";
import { SalesmanOrderDetailsClient } from "@/components/salesman/SalesmanOrderDetailsClient";

export const dynamic = "force-dynamic";

export default async function SalesmanOrderDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAuth(["SALESMAN"]);
  if (!user.organizationId) {
    throw new Error("Unauthorized salesman context.");
  }

  const { id } = await params;
  const order = await getSalesmanOrderDetails(user.id, user.organizationId, id);

  return <SalesmanOrderDetailsClient order={order} />;
}
