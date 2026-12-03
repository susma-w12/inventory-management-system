import React from "react";
import { requireAuth } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getApplicationsBucket } from "@/lib/security/application-storage";
import { SettingsClient } from "@/components/platform-admin/SettingsClient";

export const dynamic = "force-dynamic";

export default async function PlatformAdminSettingsPage() {
  const authUser = await requireAuth(["PLATFORM_ADMIN"]);
  const bucketName = getApplicationsBucket();

  const [dbUser, activePlatformAdmins] = await Promise.all([
    prisma.user.findUnique({
      where: { id: authUser.id },
      select: { lastLoginAt: true },
    }),
    prisma.user.count({
      where: { role: "PLATFORM_ADMIN", status: "ACTIVE" },
    }),
  ]);

  let bucketReachable = false;
  try {
    const supabaseAdmin = createSupabaseAdminClient();
    const { data, error } = await supabaseAdmin.storage.getBucket(bucketName);
    bucketReachable = Boolean(!error && data);
  } catch {
    bucketReachable = false;
  }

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
        storageBucket: bucketName,
        activePlatformAdmins,
      }}
      readiness={{
        resendConfigured: Boolean(process.env.RESEND_API_KEY),
        appUrlConfigured: Boolean(process.env.NEXT_PUBLIC_APP_URL),
        appUrlValue: process.env.NEXT_PUBLIC_APP_URL || null,
        bucketReachable,
      }}
    />
  );
}
