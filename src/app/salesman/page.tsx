import React from "react";
import { requireAuth } from "@/lib/auth/session";
import { getSalesmanHomeData } from "@/lib/salesman/orders";
import { SalesmanHomeClient } from "@/components/salesman/SalesmanHomeClient";

export const dynamic = "force-dynamic";

export default async function SalesmanHomePage() {
  const user = await requireAuth(["SALESMAN"]);
  const data = await getSalesmanHomeData(user);

  return <SalesmanHomeClient data={data} />;
}
