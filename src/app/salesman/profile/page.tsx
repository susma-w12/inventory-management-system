import React from "react";
import { requireAuth } from "@/lib/auth/session";
import { getSalesmanPortalProfile } from "@/lib/salesman/profile";
import { SalesmanProfileClient } from "@/components/salesman/SalesmanProfileClient";

export const dynamic = "force-dynamic";

export default async function SalesmanProfilePage() {
  const user = await requireAuth(["SALESMAN"]);
  const profile = await getSalesmanPortalProfile(user);

  return <SalesmanProfileClient profile={profile} />;
}
