import React from "react";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { getApplicationsBucket } from "@/lib/security/application-storage";
import { SettingsClient } from "@/components/platform-admin/SettingsClient";

export const dynamic = "force-dynamic";

export default async function PlatformAdminSettingsPage() {
  const authUser = await requireAuth(["PLATFORM_ADMIN"]);

  const dbUser = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: { lastLoginAt: true },
  });

  return (
    <SettingsClient
      adminUser={{
        id: authUser.id,
        firstName: authUser.firstName,
        lastName: authUser.lastName,
        email: authUser.email,
        role: authUser.role,
        status: authUser.status,
        lastLoginAt: dbUser?.lastLoginAt ? dbUser.lastLoginAt.toISOString() : null,
      }}
      platformInfo={{
        architecture: "Single Company → Distributor",
        storageBucket: getApplicationsBucket(),
      }}
    />
  );
}
