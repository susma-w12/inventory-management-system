import React from "react";
import { requireAuth } from "@/lib/auth/session";
import { AuthUserProvider } from "@/components/auth/AuthUserContext";
import { PlatformAdminShell } from "@/components/platform-admin/PlatformAdminShell";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Platform Admin - NEXORA",
  description: "NEXORA Platform Administration Portal",
};

export default async function PlatformAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth(["PLATFORM_ADMIN"]);

  return (
    <AuthUserProvider user={user}>
      <PlatformAdminShell>{children}</PlatformAdminShell>
    </AuthUserProvider>
  );
}
