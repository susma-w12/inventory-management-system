import React from "react";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth/session";
import {
  UsersClient,
  SerializedUser,
} from "@/components/platform-admin/UsersClient";

export const dynamic = "force-dynamic";

export default async function PlatformAdminUsersPage() {
  const currentUser = await requireAuth(["PLATFORM_ADMIN"]);

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      organization: {
        select: { id: true, name: true, type: true, code: true },
      },
    },
  });

  const serialized: SerializedUser[] = users.map((u) => ({
    id: u.id,
    firstName: u.firstName,
    lastName: u.lastName,
    email: u.email,
    phone: u.phone,
    employeeCode: u.employeeCode,
    role: u.role,
    status: u.status,
    organizationId: u.organizationId,
    organizationName: u.organization?.name ?? null,
    organizationType: u.organization?.type ?? null,
    organizationCode: u.organization?.code ?? null,
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    createdAt: u.createdAt.toISOString(),
  }));

  return (
    <UsersClient initialUsers={serialized} currentUserId={currentUser.id} />
  );
}
