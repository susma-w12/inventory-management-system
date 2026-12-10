import crypto from "crypto";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { validatePasswordStrength } from "@/lib/validations/auth";
import type { Prisma } from "@/generated/prisma/client";
import type { InvitationPreviewErrorReason } from "./distributor-onboarding";

export interface SalesmanInvitationPreview {
  invitationId: string;
  distributorName: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  salesmanCode: string;
  assignedBeatName: string | null;
  dateJoined: string;
  expiresAt: string;
}

export type SalesmanPreviewResult =
  | { ok: true; data: SalesmanInvitationPreview }
  | { ok: false; reason: InvitationPreviewErrorReason; error: string };

export type AcceptSalesmanInvitationResult =
  | {
      ok: true;
      data: {
        distributorOrganizationId: string;
        userId: string;
        salesmanProfileId: string;
        salesmanCode: string;
      };
    }
  | { ok: false; status: number; error: string };

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function parseSalesmanInviteMetadata(metadata: Prisma.JsonValue | null) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return {
      salesmanCode: "",
      assignedBeatId: null as string | null,
      assignedBeatName: null as string | null,
      dateJoined: null as string | null,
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
    salesmanCode: str("salesmanCode"),
    assignedBeatId: opt("assignedBeatId"),
    assignedBeatName: opt("assignedBeatName"),
    dateJoined: opt("dateJoined"),
  };
}

function generateFallbackSalesmanCode(): string {
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `SM-${suffix}`;
}

export async function getSalesmanInvitationPreview(
  rawToken: string | undefined
): Promise<SalesmanPreviewResult> {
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
          name: true,
          type: true,
          status: true,
        },
      },
    },
  });

  if (
    !invitation ||
    invitation.invitationType !== "SALESMAN" ||
    invitation.role !== "SALESMAN"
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
      error: "This invitation has already been accepted. Please sign in.",
    };
  }

  if (invitation.status === "REVOKED") {
    return {
      ok: false,
      reason: "REVOKED",
      error: "This invitation has been revoked by the distributor administrator.",
    };
  }

  if (invitation.expiresAt <= new Date()) {
    return {
      ok: false,
      reason: "EXPIRED",
      error:
        "This invitation link has expired. Ask your distributor administrator to resend a new invitation.",
    };
  }

  if (
    invitation.organization.type !== "DISTRIBUTOR" ||
    invitation.organization.status !== "ACTIVE"
  ) {
    return {
      ok: false,
      reason: "INVALID",
      error: "The inviting distributor organization is no longer active.",
    };
  }

  const meta = parseSalesmanInviteMetadata(invitation.metadata);
  const todayStr = new Date().toISOString().split("T")[0];

  return {
    ok: true,
    data: {
      invitationId: invitation.id,
      distributorName: invitation.organization.name,
      email: invitation.email,
      firstName: invitation.firstName ?? "",
      lastName: invitation.lastName ?? "",
      phone: invitation.phone ?? "",
      salesmanCode: meta.salesmanCode || "Auto-assigned",
      assignedBeatName: meta.assignedBeatName,
      dateJoined: meta.dateJoined ?? todayStr,
      expiresAt: invitation.expiresAt.toISOString(),
    },
  };
}

export async function acceptSalesmanInvitation(params: {
  rawToken: string;
  firstName: string;
  lastName: string;
  phone: string;
  password: string;
  req?: NextRequest;
}): Promise<AcceptSalesmanInvitationResult> {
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
          type: true,
          status: true,
        },
      },
    },
  });

  if (
    !invitation ||
    invitation.invitationType !== "SALESMAN" ||
    invitation.role !== "SALESMAN"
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

  if (
    invitation.organization.type !== "DISTRIBUTOR" ||
    invitation.organization.status !== "ACTIVE"
  ) {
    return {
      ok: false,
      status: 400,
      error: "The inviting distributor organization is no longer active.",
    };
  }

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

  const meta = parseSalesmanInviteMetadata(invitation.metadata);

  const supabaseAdmin = createSupabaseAdminClient();
  const { data: authData, error: authError } =
    await supabaseAdmin.auth.admin.createUser({
      email: invitation.email,
      password,
      email_confirm: true,
      user_metadata: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        role: "SALESMAN",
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

      // Verify assignedBeatId belongs to this distributor org if provided
      let resolvedBeatId: string | null = null;
      if (meta.assignedBeatId) {
        const beat = await tx.beat.findFirst({
          where: {
            id: meta.assignedBeatId,
            organizationId: invitation.organizationId,
          },
          select: { id: true },
        });
        if (beat) {
          resolvedBeatId = beat.id;
        }
      }

      if (!resolvedBeatId && meta.assignedBeatName) {
        const beatByName = await tx.beat.findFirst({
          where: {
            organizationId: invitation.organizationId,
            name: meta.assignedBeatName,
          },
          select: { id: true },
        });
        if (beatByName) {
          resolvedBeatId = beatByName.id;
        }
      }

      // Resolve unique salesmanCode for this distributor organization
      let finalSalesmanCode = meta.salesmanCode;
      if (finalSalesmanCode) {
        const existingCode = await tx.salesmanProfile.findFirst({
          where: {
            organizationId: invitation.organizationId,
            salesmanCode: finalSalesmanCode,
          },
          select: { id: true },
        });
        if (existingCode) {
          finalSalesmanCode = generateFallbackSalesmanCode();
        }
      } else {
        finalSalesmanCode = generateFallbackSalesmanCode();
      }

      const parsedDateJoined = meta.dateJoined
        ? new Date(meta.dateJoined)
        : new Date();
      const dateJoined = Number.isNaN(parsedDateJoined.getTime())
        ? new Date()
        : parsedDateJoined;

      await tx.user.create({
        data: {
          id: createdAuthUserId,
          organizationId: invitation.organizationId,
          role: "SALESMAN",
          status: "ACTIVE",
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: invitation.email,
          phone: phone.trim(),
          employeeCode: finalSalesmanCode,
          emailVerifiedAt: new Date(),
        },
      });

      const salesmanProfile = await tx.salesmanProfile.create({
        data: {
          userId: createdAuthUserId,
          organizationId: invitation.organizationId,
          salesmanCode: finalSalesmanCode,
          dateJoined,
          assignedBeatId: resolvedBeatId,
          activityStatus: "ACTIVE",
        },
        select: { id: true, salesmanCode: true },
      });

      if (resolvedBeatId) {
        await tx.salesmanBeatAssignment.createMany({
          data: [
            {
              organizationId: invitation.organizationId,
              salesmanId: createdAuthUserId,
              beatId: resolvedBeatId,
            },
          ],
          skipDuplicates: true,
        });
      }

      await tx.userInvitation.update({
        where: { id: invitation.id },
        data: {
          status: "ACCEPTED",
          acceptedAt: new Date(),
          createdUserId: createdAuthUserId,
        },
      });

      return {
        distributorOrganizationId: invitation.organizationId,
        userId: createdAuthUserId,
        salesmanProfileId: salesmanProfile.id,
        salesmanCode: salesmanProfile.salesmanCode,
      };
    });

    await recordPlatformAuditLog({
      actorUserId: createdAuthUserId,
      organizationId: txResult.distributorOrganizationId,
      action: "SALESMAN_INVITATION_ACCEPTED",
      entityType: "UserInvitation",
      entityId: invitation.id,
      metadata: {
        email: invitation.email,
        salesmanCode: txResult.salesmanCode,
        salesmanProfileId: txResult.salesmanProfileId,
      },
      req,
    });

    return { ok: true, data: txResult };
  } catch (err) {
    // Roll back Supabase Auth user if database provisioning failed
    try {
      await supabaseAdmin.auth.admin.deleteUser(createdAuthUserId);
    } catch (cleanupErr) {
      console.error(
        "[SalesmanOnboarding] Failed to roll back Supabase Auth user:",
        cleanupErr
      );
    }

    const message = err instanceof Error ? err.message : "";
    if (message === "INVITE_ALREADY_CONSUMED") {
      return {
        ok: false,
        status: 409,
        error: "This invitation has already been used.",
      };
    }
    if (message === "INVITE_EXPIRED") {
      return {
        ok: false,
        status: 410,
        error: "This invitation link has expired.",
      };
    }

    console.error("[SalesmanOnboarding] Acceptance transaction failed:", err);
    return {
      ok: false,
      status: 500,
      error: "Failed to complete salesman onboarding. Please try again.",
    };
  }
}
