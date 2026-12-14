import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { LiveRefresh } from "@/components/layout/LiveRefresh";
import { AuthUserProvider } from "@/components/auth/AuthUserContext";
import { requireAuth } from "@/lib/auth/session";

export const metadata = {
  title: "Distributor Panel - INSTOCK",
  description:
    "Distributor Operations Portal for INSTOCK Multi-Node Inventory & Stock Visibility System",
};

export default async function DistributorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth(["DISTRIBUTOR_ADMIN"]);

  return (
    <AuthUserProvider user={user}>
      <AppShell>{children}</AppShell>
      <LiveRefresh />
    </AuthUserProvider>
  );
}
