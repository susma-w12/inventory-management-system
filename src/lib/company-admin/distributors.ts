import type {
  ConnectionInitiator,
  ConnectionStatus,
  OrganizationStatus,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { notifyOrganizationRoles } from "@/lib/notifications";

export interface CompanyDistributorConnectionItem {
  connectionId: string;
  distributorId: string;
  businessName: string;
  legalName: string | null;
  code: string;
  panVat: string | null;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  territory: string | null;
  city: string | null;
  address: string | null;
  connectionStatus: ConnectionStatus;
  organizationStatus: OrganizationStatus;
  initiatedBy: ConnectionInitiator;
  isSponsored: boolean;
  distributorCodeForCompany: string | null;
  notes: string | null;
  connectedAt: string | null;
  invitedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const connectionInclude = {
  distributor: {
    include: {
      users: {
        where: { role: "DISTRIBUTOR_ADMIN" as const },
        orderBy: { createdAt: "asc" as const },
        take: 1,
        select: {
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
        },
      },
      invitationsTargeting: {
        where: { invitationType: "SPONSORED_DISTRIBUTOR" as const },
        orderBy: { createdAt: "desc" as const },
        take: 1,
        select: {
          organizationId: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          createdAt: true,
        },
      },
    },
  },
};

function formatContactName(
  firstName?: string | null,
  lastName?: string | null
): string | null {
  const combined = [firstName, lastName]
    .filter((part): part is string => Boolean(part && part.trim()))
    .map((part) => part.trim())
    .join(" ");
  return combined || null;
}

function mapConnectionRecord(
  companyId: string,
  row: Awaited<ReturnType<typeof fetchConnectionRows>>[number]
): CompanyDistributorConnectionItem {
  const adminUser = row.distributor.users[0];
  const companyInvitation = row.distributor.invitationsTargeting.find(
    (inv) => inv.organizationId === companyId
  );

  const contactPerson =
    formatContactName(adminUser?.firstName, adminUser?.lastName) ??
    formatContactName(
      companyInvitation?.firstName,
      companyInvitation?.lastName
    );

  return {
    connectionId: row.id,
    distributorId: row.distributor.id,
    businessName: row.distributor.name,
    legalName: row.distributor.legalName,
    code: row.distributor.code,
    panVat: row.distributor.panVat,
    contactPerson,
    email:
      row.distributor.email ??
      adminUser?.email ??
      companyInvitation?.email ??
      null,
    phone:
      row.distributor.phone ??
      adminUser?.phone ??
      companyInvitation?.phone ??
      null,
    territory: row.distributor.territory,
    city: row.distributor.city,
    address: row.distributor.address,
    connectionStatus: row.status,
    organizationStatus: row.distributor.status,
    initiatedBy: row.initiatedBy,
    isSponsored: row.isSponsored,
    distributorCodeForCompany: row.distributorCodeForCompany,
    notes: row.notes,
    connectedAt: row.connectedAt ? row.connectedAt.toISOString() : null,
    invitedAt: companyInvitation ? companyInvitation.createdAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function fetchConnectionRows(organizationId: string) {
  return prisma.companyDistributorConnection.findMany({
    where: { companyId: organizationId },
    include: connectionInclude,
    orderBy: [{ createdAt: "desc" }],
  });
}

export async function listCompanyDistributors(
  organizationId: string
): Promise<CompanyDistributorConnectionItem[]> {
  const rows = await fetchConnectionRows(organizationId);
  return rows.map((row) => mapConnectionRecord(organizationId, row));
}

export async function suspendCompanyDistributorConnection(params: {
  actorUserId: string;
  organizationId: string;
  connectionId: string;
  reason: string;
}): Promise<
  | { ok: true; connection: CompanyDistributorConnectionItem }
  | { ok: false; error: string }
> {
  const trimmedReason = params.reason.trim();
  if (trimmedReason.length < 3) {
    return {
      ok: false,
      error: "Please provide a clear reason (at least 3 characters) to suspend this distributor connection.",
    };
  }

  const existing = await prisma.companyDistributorConnection.findFirst({
    where: {
      id: params.connectionId,
      companyId: params.organizationId,
    },
    include: connectionInclude,
  });

  if (!existing) {
    return {
      ok: false,
      error: "Distributor connection not found for your company.",
    };
  }

  if (existing.status === "SUSPENDED") {
    return {
      ok: false,
      error: "This distributor connection is already suspended.",
    };
  }

  if (existing.status !== "ACTIVE") {
    return {
      ok: false,
      error: `Cannot suspend a connection with status ${existing.status}. Only ACTIVE connections can be suspended.`,
    };
  }

  const updated = await prisma.companyDistributorConnection.update({
    where: { id: existing.id },
    data: {
      status: "SUSPENDED",
      notes: trimmedReason,
    },
    include: connectionInclude,
  });

  await recordPlatformAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: "DISTRIBUTOR_CONNECTION_SUSPENDED",
    entityType: "CompanyDistributorConnection",
    entityId: existing.id,
    metadata: {
      distributorId: existing.distributor.id,
      distributorName: existing.distributor.name,
      distributorCode: existing.distributor.code,
      previousStatus: existing.status,
      newStatus: "SUSPENDED",
      reason: trimmedReason,
    },
  });

  await notifyOrganizationRoles({
    organizationId: existing.distributor.id,
    roles: ["DISTRIBUTOR_ADMIN"],
    type: "SYSTEM",
    title: "Connection suspended",
    message: `Your connection was suspended. Reason: ${trimmedReason}`,
    entityType: "CompanyDistributorConnection",
    entityId: existing.id,
  });

  return {
    ok: true,
    connection: mapConnectionRecord(params.organizationId, updated),
  };
}

export async function reactivateCompanyDistributorConnection(params: {
  actorUserId: string;
  organizationId: string;
  connectionId: string;
}): Promise<
  | { ok: true; connection: CompanyDistributorConnectionItem }
  | { ok: false; error: string }
> {
  const existing = await prisma.companyDistributorConnection.findFirst({
    where: {
      id: params.connectionId,
      companyId: params.organizationId,
    },
    include: connectionInclude,
  });

  if (!existing) {
    return {
      ok: false,
      error: "Distributor connection not found for your company.",
    };
  }

  if (existing.status === "ACTIVE") {
    return {
      ok: false,
      error: "This distributor connection is already active.",
    };
  }

  if (existing.status !== "SUSPENDED") {
    return {
      ok: false,
      error: `Cannot reactivate a connection with status ${existing.status}. Only SUSPENDED connections can be reactivated.`,
    };
  }

  const updated = await prisma.companyDistributorConnection.update({
    where: { id: existing.id },
    data: {
      status: "ACTIVE",
      connectedAt: existing.connectedAt ?? new Date(),
    },
    include: connectionInclude,
  });

  await recordPlatformAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: "DISTRIBUTOR_CONNECTION_REACTIVATED",
    entityType: "CompanyDistributorConnection",
    entityId: existing.id,
    metadata: {
      distributorId: existing.distributor.id,
      distributorName: existing.distributor.name,
      distributorCode: existing.distributor.code,
      previousStatus: existing.status,
      newStatus: "ACTIVE",
    },
  });

  await notifyOrganizationRoles({
    organizationId: existing.distributor.id,
    roles: ["DISTRIBUTOR_ADMIN"],
    type: "SYSTEM",
    title: "Connection reactivated",
    message: `Your connection was reactivated. You can order again.`,
    entityType: "CompanyDistributorConnection",
    entityId: existing.id,
  });

  return {
    ok: true,
    connection: mapConnectionRecord(params.organizationId, updated),
  };
}
