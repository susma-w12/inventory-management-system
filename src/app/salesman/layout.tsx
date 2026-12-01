import React from "react";
import { SalesmanProvider } from "@/components/salesman/SalesmanContext";
import { MobileAppShell } from "@/components/salesman/MobileAppShell";

export default function SalesmanLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SalesmanProvider>
      <MobileAppShell>{children}</MobileAppShell>
    </SalesmanProvider>
  );
}
