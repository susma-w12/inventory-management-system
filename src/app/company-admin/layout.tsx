import React from "react";
import { AppShell } from "@/components/layout/AppShell";

export const metadata = {
  title: "Company Admin - Himalayan FMCG Inventory System",
  description: "Company Admin Portal for Multi-Node FMCG Inventory & Stock Visibility System (Nepal)",
};

export default function CompanyAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
