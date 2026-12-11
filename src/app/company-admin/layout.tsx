import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthUserProvider } from "@/components/auth/AuthUserContext";
import { requireAuth } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Company Panel - INSTOCK",
  description:
    "Company Admin Portal for INSTOCK Multi-Node Inventory & Stock Visibility System",
};

export default async function CompanyAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth(["COMPANY_ADMIN"]);

  return (
    <AuthUserProvider user={user}>
      <AppShell>{children}</AppShell>
    </AuthUserProvider>
  );
}
