import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthUserProvider } from "@/components/auth/AuthUserContext";
import { requireAuth } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Kathmandu Suppliers - Distributor Admin Portal",
  description:
    "Distributor Operations Portal for Himalayan FMCG Inventory & Stock Visibility System",
};

export default async function DistributorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth(["DISTRIBUTOR_ADMIN", "DISTRIBUTOR_EMPLOYEE"]);

  return (
    <AuthUserProvider user={user}>
      <AppShell>{children}</AppShell>
    </AuthUserProvider>
  );
}
