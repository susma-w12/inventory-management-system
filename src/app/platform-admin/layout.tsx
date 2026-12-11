import React from "react";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { AuthUserProvider } from "@/components/auth/AuthUserContext";
import { PlatformAdminShell } from "@/components/platform-admin/PlatformAdminShell";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Platform Admin - INSTOCK",
  description: "INSTOCK Platform Administration Portal",
};

export default async function PlatformAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth(["PLATFORM_ADMIN"]);
  const pendingApplicationsCount = await prisma.organizationApplication.count({
    where: {
      applicationType: "COMPANY_REGISTRATION",
      status: { in: ["SUBMITTED", "UNDER_REVIEW", "INFO_REQUESTED"] },
    },
  });

  return (
    <AuthUserProvider user={user}>
      <PlatformAdminShell pendingApplicationsCount={pendingApplicationsCount}>
        {children}
      </PlatformAdminShell>
    </AuthUserProvider>
  );
}
