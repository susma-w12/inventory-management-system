import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthUserProvider } from "@/components/auth/AuthUserContext";
import { requireAuth } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Company Admin - Himalayan FMCG Inventory System",
  description:
    "Company Admin Portal for Multi-Node FMCG Inventory & Stock Visibility System (Nepal)",
};

export default async function CompanyAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth(["COMPANY_ADMIN", "COMPANY_EMPLOYEE"]);

  return (
    <AuthUserProvider user={user}>
      <AppShell>{children}</AppShell>
    </AuthUserProvider>
  );
}
