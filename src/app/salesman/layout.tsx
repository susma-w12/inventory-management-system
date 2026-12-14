import React from "react";
import { MobileAppShell } from "@/components/salesman/MobileAppShell";
import { AuthUserProvider } from "@/components/auth/AuthUserContext";
import { LiveRefresh } from "@/components/layout/LiveRefresh";
import { requireAuth } from "@/lib/auth/session";
import { getSalesmanPortalProfile } from "@/lib/salesman/profile";

export default async function SalesmanLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth(["SALESMAN"]);
  const portalProfile = await getSalesmanPortalProfile(user);

  return (
    <AuthUserProvider user={user}>
      <MobileAppShell
        profile={{
          name: portalProfile.name,
          employeeCode: portalProfile.salesmanCode,
          territory: portalProfile.assignedBeat,
          distributorName: portalProfile.distributorName,
          distributorLogoUrl: portalProfile.distributorLogoUrl,
        }}
      >
        {children}
      </MobileAppShell>
      <LiveRefresh />
    </AuthUserProvider>
  );
}
