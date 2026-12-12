import crypto from "crypto";
import type { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { COMPANY_SETTINGS_CACHE_TAG } from "@/lib/company-admin/settings";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { validatePasswordStrength } from "@/lib/validations/auth";
import type { Prisma } from "@/generated/prisma/client";

export type InvitationPreviewErrorReason =
  | "MISSING"
  | "INVALID"
  | "EXPIRED"
  | "REVOKED"
  | "ACCEPTED";

export interface DistributorInvitationPreview {
  invitationId: string;
  companyName: string;
  businessName: string;
  partnerCode: string | null;
  panVat: string;
  territory: string;
  city: string;
  address: string | null;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  expiresAt: string;
}

export type PreviewResult =
  | { ok: true; data: DistributorInvitationPreview }
  | { ok: false; reason: InvitationPreviewErrorReason; error: string };

export type AcceptInvitationResult =
  | {
      ok: true;
      data: {
        distributorOrganizationId: string;
        userId: string;
        connectionId: string;
      };
    }
  | { ok: false; status: number; error: string };

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function parseInviteMetadata(metadata: Prisma.JsonValue | null) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return {
      businessName: "",
      partnerCode: null as string | null,
      panVat: "",
      territory: "",
      city: "",
      address: null as string | null,
    };
  }
  const record = metadata as Record<string, unknown>;
  const str = (k: string) =>
    typeof record[k] === "string" ? record[k].trim() : "";
  const opt = (k: string) => {
    const val = str(k);
    return val.length > 0 ? val : null;
  };
  return {
    businessName: str("businessName"),
    partnerCode: opt("partnerCode"),
    panVat: str("panVat"),
    territory: str("territory"),
    city: str("city"),
    address: opt("address"),
  };
}

function generateFallbackDistributorCode(businessName: string): string {
  const prefix = businessName
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6)
    .padEnd(3, "X");
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `DIST-${prefix}-${suffix}`;
}

export async function getDistributorInvitationPreview(
  rawToken: string | undefined
): Promise<PreviewResult> {
  const token = rawToken?.trim() ?? "";
  if (!token) {
    return {
      ok: false,
      reason: "MISSING",
      error: "No invitation token was provided in the link.",
    };
  }

  const tokenHash = hashToken(token);
  const invitation = await prisma.userInvitation.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      invitationType: true,
      role: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      status: true,
      expiresAt: true,
      metadata: true,
      organization: {
        select: {
          id: true,
          name: true,
          status: true,
        },
      },
    },
  });

  if (
    !invitation ||
    invitation.invitationType !== "SPONSORED_DISTRIBUTOR" ||
    invitation.role !== "DISTRIBUTOR_ADMIN"
  ) {
    return {
      ok: false,
      reason: "INVALID",
      error: "This invitation link is invalid or does not exist.",
    };
  }

  if (invitation.status === "ACCEPTED") {
    return {
      ok: false,
      reason: "ACCEPTED",
      error:
        "This invitation has already been accepted. Please sign in to your distributor account.",
    };
  }

  if (invitation.status === "REVOKED") {
    return {
      ok: false,
      reason: "REVOKED",
      error: "This invitation has been revoked by the inviting company.",
    };
  }

  if (invitation.expiresAt <= new Date()) {
    return {
      ok: false,
      reason: "EXPIRED",
      error:
        "This invitation link has expired. Ask your company administrator to send a fresh invitation.",
    };
  }

  if (invitation.organization.status !== "ACTIVE") {
    return {
      ok: false,
      reason: "INVALID",
      error: "The inviting company account is currently inactive.",
    };
  }

  const meta = parseInviteMetadata(invitation.metadata);

  return {
    ok: true,
    data: {
      invitationId: invitation.id,
      companyName: invitation.organization.name,
      businessName: meta.businessName || "Distributor Business",
      partnerCode: meta.partnerCode,
      panVat: meta.panVat,
      territory: meta.territory,
      city: meta.city,
      address: meta.address,
      email: invitation.email,
      firstName: invitation.firstName ?? "",
      lastName: invitation.lastName ?? "",
      phone: invitation.phone ?? "",
      expiresAt: invitation.expiresAt.toISOString(),
    },
  };
}

export async function acceptSponsoredDistributorInvitation(params: {
  rawToken: string;
  firstName: string;
  lastName: string;
  phone: string;
  password: string;
  req?: NextRequest;
}): Promise<AcceptInvitationResult> {
  const { rawToken, firstName, lastName, phone, password, req } = params;

  const passwordError = validatePasswordStrength(password);
  if (passwordError) {
    return { ok: false, status: 400, error: passwordError };
  }

  const token = rawToken.trim();
  if (!token) {
    return { ok: false, status: 400, error: "Invitation token is required." };
  }

  const tokenHash = hashToken(token);
  const now = new Date();

  const invitation = await prisma.userInvitation.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      invitationType: true,
      organizationId: true,
      email: true,
      role: true,
      status: true,
      expiresAt: true,
      invitedById: true,
      metadata: true,
      organization: {
        select: {
          id: true,
          name: true,
          status: true,
        },
      },
    },
  });

  if (
    !invitation ||
    invitation.invitationType !== "SPONSORED_DISTRIBUTOR" ||
    invitation.role !== "DISTRIBUTOR_ADMIN"
  ) {
    return { ok: false, status: 404, error: "Invalid invitation link." };
  }

  if (invitation.status === "ACCEPTED") {
    return {
      ok: false,
      status: 409,
      error: "This invitation has already been accepted.",
    };
  }

  if (invitation.status === "REVOKED") {
    return {
      ok: false,
      status: 410,
      error: "This invitation has been revoked.",
    };
  }

  if (invitation.expiresAt <= now) {
    return {
      ok: false,
      status: 410,
      error: "This invitation link has expired.",
    };
  }

  if (invitation.organization.status !== "ACTIVE") {
    return {
      ok: false,
      status: 400,
      error: "The inviting company is no longer active.",
    };
  }

  const meta = parseInviteMetadata(invitation.metadata);
  const businessName = meta.businessName || "Distributor Business";

  // Check duplicate user / organization before creating Supabase Auth user
  const existingUser = await prisma.user.findUnique({
    where: { email: invitation.email },
    select: { id: true },
  });
  if (existingUser) {
    return {
      ok: false,
      status: 409,
      error: "An account with this email address already exists.",
    };
  }

  if (meta.panVat) {
    const existingByPan = await prisma.organization.findFirst({
      where: { panVat: meta.panVat },
      select: { id: true },
    });
    if (existingByPan) {
      return {
        ok: false,
        status: 409,
        error: "An organization with this PAN/VAT number is already registered.",
      };
    }
  }

  let orgCode = meta.partnerCode;
  if (orgCode) {
    const existingByCode = await prisma.organization.findUnique({
      where: { code: orgCode },
      select: { id: true },
    });
    if (existingByCode) {
      return {
        ok: false,
        status: 409,
        error: "An organization with this partner code already exists.",
      };
    }
  } else {
    orgCode = generateFallbackDistributorCode(businessName);
  }

  // Create Supabase Auth user (auto-confirmed via trusted invitation link)
  const supabaseAdmin = createSupabaseAdminClient();
  const { data: authData, error: authError } =
    await supabaseAdmin.auth.admin.createUser({
      email: invitation.email,
      password,
      email_confirm: true,
      user_metadata: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        role: "DISTRIBUTOR_ADMIN",
      },
    });

  if (authError || !authData?.user) {
    const message =
      authError?.message || "Failed to provision authentication account.";
    const isDuplicate = message.toLowerCase().includes("already");
    return {
      ok: false,
      status: isDuplicate ? 409 : 500,
      error: isDuplicate
        ? "An authentication account with this email already exists."
        : message,
    };
  }

  const createdAuthUserId = authData.user.id;

  try {
    const txResult = await prisma.$transaction(async (tx) => {
      // Re-check invitation inside transaction to prevent concurrent double-acceptance
      const freshInvite = await tx.userInvitation.findUnique({
        where: { id: invitation.id },
        select: { status: true, expiresAt: true },
      });

      if (!freshInvite || freshInvite.status !== "PENDING") {
        throw new Error("INVITE_ALREADY_CONSUMED");
      }
      if (freshInvite.expiresAt <= new Date()) {
        throw new Error("INVITE_EXPIRED");
      }

      const distributorOrg = await tx.organization.create({
        data: {
          type: "DISTRIBUTOR",
          code: orgCode,
          name: businessName,
          legalName: businessName,
          panVat: meta.panVat || null,
          email: invitation.email,
          phone: phone.trim(),
          address: meta.address,
          city: meta.city || null,
          territory: meta.territory || null,
          status: "ACTIVE",
        },
        select: { id: true, code: true },
      });

      await tx.organizationSettings.create({
        data: {
          organizationId: distributorOrg.id,
          panVat: meta.panVat || null,
        },
      });

      await tx.user.create({
        data: {
          id: createdAuthUserId,
          organizationId: distributorOrg.id,
          role: "DISTRIBUTOR_ADMIN",
          status: "ACTIVE",
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: invitation.email,
          phone: phone.trim(),
          emailVerifiedAt: now,
        },
      });

      const connection = await tx.companyDistributorConnection.create({
        data: {
          companyId: invitation.organizationId,
          distributorId: distributorOrg.id,
          status: "ACTIVE",
          initiatedBy: "COMPANY",
          requestedByUserId: invitation.invitedById,
          approvedByUserId: createdAuthUserId,
          distributorCodeForCompany: meta.partnerCode || distributorOrg.code,
          isSponsored: true,
          connectedAt: now,
        },
        select: { id: true },
      });

      await tx.userInvitation.update({
        where: { id: invitation.id },
        data: {
          status: "ACCEPTED",
          acceptedAt: now,
          targetOrganizationId: distributorOrg.id,
          createdUserId: createdAuthUserId,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
        },
      });

      // NOTE: Do NOT create any default DISTRIBUTOR_GODOWN warehouse here.
      // Distributor Admins create their own warehouses after activation.

      return {
        distributorOrganizationId: distributorOrg.id,
        userId: createdAuthUserId,
        connectionId: connection.id,
      };
    });

    // The new distributor organization has a settings row now. Clear the
    // settings cache so no earlier default read can stay cached for it.
    revalidateTag(COMPANY_SETTINGS_CACHE_TAG, "max");

    await recordPlatformAuditLog({
      actorUserId: txResult.userId,
      organizationId: txResult.distributorOrganizationId,
      action: "DISTRIBUTOR_INVITATION_ACCEPTED",
      entityType: "UserInvitation",
      entityId: invitation.id,
      metadata: {
        companyId: invitation.organizationId,
        distributorOrganizationId: txResult.distributorOrganizationId,
        connectionId: txResult.connectionId,
        email: invitation.email,
      },
      req,
    });

    return { ok: true, data: txResult };
  } catch (error) {
    // Roll back Supabase Auth user on DB failure
    try {
      await supabaseAdmin.auth.admin.deleteUser(createdAuthUserId);
    } catch (rollbackError) {
      console.error(
        "[DistributorOnboarding] Failed to roll back Supabase user:",
        rollbackError
      );
    }

    if (error instanceof Error) {
      if (error.message === "INVITE_ALREADY_CONSUMED") {
        return {
          ok: false,
          status: 409,
          error: "This invitation has already been accepted or revoked.",
        };
      }
      if (error.message === "INVITE_EXPIRED") {
        return {
          ok: false,
          status: 410,
          error: "This invitation link has expired.",
        };
      }
    }

    console.error(
      "[DistributorOnboarding] Failed to accept distributor invitation:",
      error
    );
    return {
      ok: false,
      status: 500,
      error: "Failed to activate distributor account. Please try again.",
    };
  }
}
