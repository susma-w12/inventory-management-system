import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import type { InvitationStatus, Prisma } from "@/generated/prisma/client";

const INVITATION_EXPIRY_DAYS = 7;
const INVITATION_EXPIRY_MS = INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000;

export type EffectiveInvitationStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REVOKED"
  | "EXPIRED";

export interface DistributorInvitationMetadata {
  businessName: string;
  partnerCode: string | null;
  panVat: string;
  territory: string;
  city: string;
  address: string | null;
}

export interface CompanyDistributorInvitationItem {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  businessName: string;
  partnerCode: string | null;
  panVat: string;
  territory: string;
  city: string;
  address: string | null;
  status: InvitationStatus;
  effectiveStatus: EffectiveInvitationStatus;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
}

export interface CreateDistributorInvitationInput {
  businessName: string;
  partnerCode?: string;
  panVat: string;
  territory: string;
  city: string;
  address?: string;
  adminFirstName: string;
  adminLastName: string;
  adminEmail: string;
  adminPhone: string;
}

export type InvitationServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function generateInvitationToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  return { rawToken, tokenHash };
}

function buildInvitationUrl(origin: string, rawToken: string): string {
  const baseUrl = origin.replace(/\/+$/, "");
  return `${baseUrl}/invite/distributor?token=${encodeURIComponent(rawToken)}`;
}

export function computeEffectiveInvitationStatus(
  status: InvitationStatus,
  expiresAt: Date,
  now: Date = new Date()
): EffectiveInvitationStatus {
  if (status === "PENDING" && expiresAt <= now) {
    return "EXPIRED";
  }
  return status;
}

function parseInvitationMetadata(
  metadata: Prisma.JsonValue | null
): DistributorInvitationMetadata {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return {
      businessName: "Unnamed Distributor",
      partnerCode: null,
      panVat: "",
      territory: "",
      city: "",
      address: null,
    };
  }

  const record = metadata as Record<string, unknown>;
  const readStr = (key: string, fallback = "") =>
    typeof record[key] === "string" ? record[key].trim() : fallback;
  const readOptionalStr = (key: string) => {
    const val = typeof record[key] === "string" ? record[key].trim() : "";
    return val.length > 0 ? val : null;
  };

  return {
    businessName: readStr("businessName", "Unnamed Distributor"),
    partnerCode: readOptionalStr("partnerCode"),
    panVat: readStr("panVat"),
    territory: readStr("territory"),
    city: readStr("city"),
    address: readOptionalStr("address"),
  };
}

function mapInvitationRecord(row: {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  status: InvitationStatus;
  expiresAt: Date;
  acceptedAt: Date | null;
  createdAt: Date;
  metadata: Prisma.JsonValue | null;
}): CompanyDistributorInvitationItem {
  const meta = parseInvitationMetadata(row.metadata);
  return {
    id: row.id,
    email: row.email,
    firstName: row.firstName ?? "",
    lastName: row.lastName ?? "",
    phone: row.phone ?? "",
    businessName: meta.businessName,
    partnerCode: meta.partnerCode,
    panVat: meta.panVat,
    territory: meta.territory,
    city: meta.city,
    address: meta.address,
    status: row.status,
    effectiveStatus: computeEffectiveInvitationStatus(row.status, row.expiresAt),
    expiresAt: row.expiresAt.toISOString(),
    acceptedAt: row.acceptedAt ? row.acceptedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listCompanyDistributorInvitations(
  organizationId: string
): Promise<CompanyDistributorInvitationItem[]> {
  const rows = await prisma.userInvitation.findMany({
    where: {
      organizationId,
      invitationType: "SPONSORED_DISTRIBUTOR",
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      status: true,
      expiresAt: true,
      acceptedAt: true,
      createdAt: true,
      metadata: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return rows.map(mapInvitationRecord);
}

export async function createSponsoredDistributorInvitation(params: {
  actorUserId: string;
  organizationId: string;
  origin: string;
  input: CreateDistributorInvitationInput;
}): Promise<
  InvitationServiceResult<{
    invitation: CompanyDistributorInvitationItem;
    invitationUrl: string;
  }>
> {
  const { actorUserId, organizationId, origin, input } = params;
  const normalizedEmail = input.adminEmail.trim().toLowerCase();
  const normalizedPartnerCode = input.partnerCode?.trim().toUpperCase() || null;
  const normalizedPanVat = input.panVat.trim();
  const now = new Date();

  // 1. Check duplicate existing user
  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });
  if (existingUser) {
    return {
      ok: false,
      error: "A user account with this email address already exists.",
    };
  }

  // 2. Check active non-expired invitation for same email and company
  const activeInvitation = await prisma.userInvitation.findFirst({
    where: {
      organizationId,
      email: normalizedEmail,
      invitationType: "SPONSORED_DISTRIBUTOR",
      status: "PENDING",
      expiresAt: { gt: now },
    },
    select: { id: true },
  });
  if (activeInvitation) {
    return {
      ok: false,
      error:
        "An active pending invitation already exists for this email address.",
    };
  }

  // 3. Check duplicate organization details (PAN/VAT or partner code)
  const existingOrg = await prisma.organization.findFirst({
    where: {
      OR: [
        { panVat: normalizedPanVat },
        ...(normalizedPartnerCode ? [{ code: normalizedPartnerCode }] : []),
      ],
    },
    select: { id: true, panVat: true, code: true },
  });
  if (existingOrg) {
    if (existingOrg.panVat === normalizedPanVat) {
      return {
        ok: false,
        error: "An organization with this PAN/VAT number already exists.",
      };
    }
    return {
      ok: false,
      error: "An organization with this partner code already exists.",
    };
  }

  const { rawToken, tokenHash } = generateInvitationToken();
  const expiresAt = new Date(now.getTime() + INVITATION_EXPIRY_MS);

  const metadata: DistributorInvitationMetadata = {
    businessName: input.businessName.trim(),
    partnerCode: normalizedPartnerCode,
    panVat: normalizedPanVat,
    territory: input.territory.trim(),
    city: input.city.trim(),
    address: input.address?.trim() || null,
  };

  const created = await prisma.userInvitation.create({
    data: {
      invitationType: "SPONSORED_DISTRIBUTOR",
      organizationId,
      email: normalizedEmail,
      firstName: input.adminFirstName.trim(),
      lastName: input.adminLastName.trim(),
      phone: input.adminPhone.trim(),
      role: "DISTRIBUTOR_ADMIN",
      tokenHash,
      status: "PENDING",
      expiresAt,
      invitedById: actorUserId,
      metadata: metadata as unknown as Prisma.InputJsonValue,
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      status: true,
      expiresAt: true,
      acceptedAt: true,
      createdAt: true,
      metadata: true,
    },
  });

  await recordPlatformAuditLog({
    actorUserId,
    organizationId,
    action: "DISTRIBUTOR_INVITATION_CREATED",
    entityType: "UserInvitation",
    entityId: created.id,
    metadata: {
      email: created.email,
      businessName: metadata.businessName,
      panVat: metadata.panVat,
      expiresAt: created.expiresAt.toISOString(),
    },
  });

  return {
    ok: true,
    data: {
      invitation: mapInvitationRecord(created),
      invitationUrl: buildInvitationUrl(origin, rawToken),
    },
  };
}

export async function revokeDistributorInvitation(params: {
  actorUserId: string;
  organizationId: string;
  invitationId: string;
}): Promise<InvitationServiceResult<CompanyDistributorInvitationItem>> {
  const { actorUserId, organizationId, invitationId } = params;

  const existing = await prisma.userInvitation.findFirst({
    where: {
      id: invitationId,
      organizationId,
      invitationType: "SPONSORED_DISTRIBUTOR",
    },
    select: {
      id: true,
      email: true,
      status: true,
      metadata: true,
    },
  });

  if (!existing) {
    return { ok: false, error: "Invitation not found." };
  }

  if (existing.status === "ACCEPTED") {
    return {
      ok: false,
      error: "Accepted invitations cannot be revoked.",
    };
  }

  if (existing.status === "REVOKED") {
    return {
      ok: false,
      error: "This invitation has already been revoked.",
    };
  }

  const updated = await prisma.userInvitation.update({
    where: { id: existing.id },
    data: { status: "REVOKED" },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      status: true,
      expiresAt: true,
      acceptedAt: true,
      createdAt: true,
      metadata: true,
    },
  });

  const meta = parseInvitationMetadata(updated.metadata);

  await recordPlatformAuditLog({
    actorUserId,
    organizationId,
    action: "DISTRIBUTOR_INVITATION_REVOKED",
    entityType: "UserInvitation",
    entityId: updated.id,
    metadata: {
      email: updated.email,
      businessName: meta.businessName,
    },
  });

  return {
    ok: true,
    data: mapInvitationRecord(updated),
  };
}

export async function resendDistributorInvitation(params: {
  actorUserId: string;
  organizationId: string;
  origin: string;
  invitationId: string;
}): Promise<
  InvitationServiceResult<{
    invitation: CompanyDistributorInvitationItem;
    invitationUrl: string;
  }>
> {
  const { actorUserId, organizationId, origin, invitationId } = params;

  const existing = await prisma.userInvitation.findFirst({
    where: {
      id: invitationId,
      organizationId,
      invitationType: "SPONSORED_DISTRIBUTOR",
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      status: true,
      metadata: true,
    },
  });

  if (!existing) {
    return { ok: false, error: "Invitation not found." };
  }

  if (existing.status === "ACCEPTED") {
    return {
      ok: false,
      error: "Accepted invitations cannot be resent.",
    };
  }

  if (existing.status === "REVOKED") {
    return {
      ok: false,
      error: "Revoked invitations cannot be resent. Create a new invitation instead.",
    };
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: existing.email },
    select: { id: true },
  });
  if (existingUser) {
    return {
      ok: false,
      error: "A user account with this email address already exists.",
    };
  }

  const { rawToken, tokenHash } = generateInvitationToken();
  const expiresAt = new Date(Date.now() + INVITATION_EXPIRY_MS);

  const created = await prisma.$transaction(async (tx) => {
    await tx.userInvitation.update({
      where: { id: existing.id },
      data: { status: "REVOKED" },
    });

    return tx.userInvitation.create({
      data: {
        invitationType: "SPONSORED_DISTRIBUTOR",
        organizationId,
        email: existing.email,
        firstName: existing.firstName,
        lastName: existing.lastName,
        phone: existing.phone,
        role: "DISTRIBUTOR_ADMIN",
        tokenHash,
        status: "PENDING",
        expiresAt,
        invitedById: actorUserId,
        metadata: existing.metadata ?? undefined,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        status: true,
        expiresAt: true,
        acceptedAt: true,
        createdAt: true,
        metadata: true,
      },
    });
  });

  const meta = parseInvitationMetadata(created.metadata);

  await recordPlatformAuditLog({
    actorUserId,
    organizationId,
    action: "DISTRIBUTOR_INVITATION_RESENT",
    entityType: "UserInvitation",
    entityId: created.id,
    metadata: {
      previousInvitationId: existing.id,
      email: created.email,
      businessName: meta.businessName,
      expiresAt: created.expiresAt.toISOString(),
    },
  });

  return {
    ok: true,
    data: {
      invitation: mapInvitationRecord(created),
      invitationUrl: buildInvitationUrl(origin, rawToken),
    },
  };
}
