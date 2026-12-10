import React, { Suspense } from "react";
import { requireAuth } from "@/lib/auth/session";
import { getSalesmanNewOrderFormData } from "@/lib/salesman/orders";
import { SalesmanNewOrderClient } from "@/components/salesman/SalesmanNewOrderClient";

export const dynamic = "force-dynamic";

export default async function SalesmanNewOrderPage() {
  const user = await requireAuth(["SALESMAN"]);
  if (!user.organizationId) {
    throw new Error("Unauthorized salesman context.");
  }

  const formData = await getSalesmanNewOrderFormData(
    user.id,
    user.organizationId
  );

  return (
    <Suspense
      fallback={
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-500">
          Loading order builder...
        </div>
      }
    >
      <SalesmanNewOrderClient formData={formData} />
    </Suspense>
  );
}
