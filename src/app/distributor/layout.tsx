import React from "react";
import { AppShell } from "@/components/layout/AppShell";

export const metadata = {
  title: "Kathmandu Suppliers - Distributor Admin Portal",
  description: "Distributor Operations Portal for Himalayan FMCG Inventory & Stock Visibility System",
};

export default function DistributorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
