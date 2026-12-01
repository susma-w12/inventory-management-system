import React from "react";
import { SalesmanProvider } from "@/components/salesman/SalesmanContext";
import { MobileAppShell } from "@/components/salesman/MobileAppShell";
import { AuthUserProvider } from "@/components/auth/AuthUserContext";
import { requireAuth } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function SalesmanLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth(["SALESMAN"]);

  return (
    <AuthUserProvider user={user}>
      <SalesmanProvider>
        <MobileAppShell>{children}</MobileAppShell>
      </SalesmanProvider>
    </AuthUserProvider>
  );
}
