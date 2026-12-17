import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { COMPANY_SETTINGS_CACHE_TAG } from "@/lib/company-admin/settings";
import { requireApiAuth } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { notifyUserIds } from "@/lib/notifications";
import {
  sendCompanyApplicationApprovedEmail,
  sendCompanyApplicationInfoRequestedEmail,
  sendCompanyApplicationRejectedEmail,
} from "@/lib/email/resend";

interface ApplicationJsonPayload {
  companyMetadata?: {
    companyPhone?: string;
    companyEmail?: string;
    currency?: string;
    timezone?: string;
  };
  adminAccount?: {
    supabaseUserId?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    employeeCode?: string | null;
  };
}

function normalizeOrganizationCodeBase(name: string): string {
  const normalized = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 20)
    .replace(/-+$/g, "");

  return normalized || "COMPANY";
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["PLATFORM_ADMIN"]);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const action = body?.action as
      | "APPROVE"
      | "REJECT"
      | "MARK_UNDER_REVIEW"
      | "REQUEST_INFO";
    const notes = typeof body?.notes === "string" ? body.notes.trim() : "";

    if (
      action !== "APPROVE" &&
      action !== "REJECT" &&
      action !== "MARK_UNDER_REVIEW" &&
      action !== "REQUEST_INFO"
    ) {
      return NextResponse.json(
        {
          error:
            "Action must be APPROVE, REJECT, MARK_UNDER_REVIEW, or REQUEST_INFO.",
        },
        { status: 400 }
      );
    }

    const application = await prisma.organizationApplication.findUnique({
      where: { id },
    });

    if (!application) {
      return NextResponse.json(
        { error: "Application not found." },
        { status: 404 }
      );
    }

    if (application.status === "ACTIVATED" || application.status === "REJECTED") {
      return NextResponse.json(
        { error: `Application is already ${application.status}.` },
        { status: 409 }
      );
    }

    const origin =
      process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;

    if (action === "MARK_UNDER_REVIEW") {
      await prisma.organizationApplication.update({
        where: { id },
        data: {
          status: "UNDER_REVIEW",
          reviewNotes: notes || application.reviewNotes,
          reviewedById: auth.user.id,
          reviewedAt: new Date(),
        },
      });

      await recordPlatformAuditLog({
        actorUserId: auth.user.id,
        action: "APPLICATION_MARKED_UNDER_REVIEW",
        entityType: "OrganizationApplication",
        entityId: id,
        metadata: {
          organizationName: application.organizationName,
          applicantEmail: application.applicantEmail,
          notes: notes || null,
        },
        req: request,
      });

      return NextResponse.json({ success: true, status: "UNDER_REVIEW" });
    }

    if (action === "REQUEST_INFO") {
      if (!notes) {
        return NextResponse.json(
          {
            error:
              "A clear message is required when requesting additional information.",
          },
          { status: 400 }
        );
      }

      await prisma.organizationApplication.update({
        where: { id },
        data: {
          status: "INFO_REQUESTED",
          infoRequestedMessage: notes,
          reviewedById: auth.user.id,
          reviewedAt: new Date(),
        },
      });

      await recordPlatformAuditLog({
        actorUserId: auth.user.id,
        action: "APPLICATION_INFO_REQUESTED",
        entityType: "OrganizationApplication",
        entityId: id,
        metadata: {
          organizationName: application.organizationName,
          applicantEmail: application.applicantEmail,
          message: notes,
        },
        req: request,
      });

      await sendCompanyApplicationInfoRequestedEmail({
        to: application.applicantEmail,
        applicantName: application.applicantName,
        companyName: application.organizationName,
        message: notes,
        actionUrl: `${origin}/pending-approval`,
      });

      return NextResponse.json({ success: true, status: "INFO_REQUESTED" });
    }

    const payload = (application.documentsJson ?? {}) as ApplicationJsonPayload;

    if (action === "REJECT") {
      if (!notes) {
        return NextResponse.json(
          { error: "A rejection reason is required when rejecting an application." },
          { status: 400 }
        );
      }

      await prisma.organizationApplication.update({
        where: { id },
        data: {
          status: "REJECTED",
          rejectionReason: notes,
          reviewedById: auth.user.id,
          reviewedAt: new Date(),
        },
      });

      // Safe cleanup of unactivated Supabase Auth account so the applicant can reapply
      const supabaseUserId = payload.adminAccount?.supabaseUserId;
      let authCleanupStatus = "NO_LINKED_AUTH_USER";

      if (supabaseUserId) {
        const existingPrismaUser = await prisma.user.findFirst({
          where: {
            OR: [
              { id: supabaseUserId },
              {
                email: {
                  equals: application.applicantEmail,
                  mode: "insensitive",
                },
              },
            ],
          },
          select: { id: true, organizationId: true },
        });

        const otherActiveApp = await prisma.organizationApplication.findFirst({
          where: {
            id: { not: id },
            applicantEmail: {
              equals: application.applicantEmail,
              mode: "insensitive",
            },
            status: {
              in: [
                "SUBMITTED",
                "UNDER_REVIEW",
                "INFO_REQUESTED",
                "APPROVED",
                "ACTIVATED",
              ],
            },
          },
          select: { id: true },
        });

        if (existingPrismaUser || otherActiveApp) {
          authCleanupStatus = "SKIPPED_EXISTING_USER_OR_ACTIVE_APPLICATION";
        } else {
          const supabaseAdmin = createSupabaseAdminClient();
          const { error: deleteError } =
            await supabaseAdmin.auth.admin.deleteUser(supabaseUserId);

          if (!deleteError) {
            authCleanupStatus = "DELETED_UNACTIVATED_AUTH_USER";
            await recordPlatformAuditLog({
              actorUserId: auth.user.id,
              action: "UNACTIVATED_AUTH_USER_DELETED",
              entityType: "OrganizationApplication",
              entityId: id,
              metadata: {
                deletedSupabaseUserId: supabaseUserId,
                applicantEmail: application.applicantEmail,
                reason: "Application rejected; safe reapplication cleanup",
              },
              req: request,
            });
          } else if (
            deleteError.message.toLowerCase().includes("not found") ||
            deleteError.status === 404
          ) {
            authCleanupStatus = "ALREADY_ABSENT";
          } else {
            authCleanupStatus = `CLEANUP_FAILED: ${deleteError.message}`;
          }
        }
      }

      await recordPlatformAuditLog({
        actorUserId: auth.user.id,
        action: "APPLICATION_REJECTED",
        entityType: "OrganizationApplication",
        entityId: id,
        metadata: {
          organizationName: application.organizationName,
          applicantEmail: application.applicantEmail,
          reason: notes,
          authCleanupStatus,
        },
        req: request,
      });

      await sendCompanyApplicationRejectedEmail({
        to: application.applicantEmail,
        applicantName: application.applicantName,
        companyName: application.organizationName,
        reason: notes,
      });

      return NextResponse.json({
        success: true,
        status: "REJECTED",
        authCleanupStatus,
      });
    }

    // APPROVE: Create Organization, OrganizationSettings, and Company Admin User atomically
    const companyMeta = payload.companyMetadata ?? {};
    const adminMeta = payload.adminAccount ?? {};

    if (!adminMeta.supabaseUserId) {
      return NextResponse.json(
        {
          error:
            "Application is missing linked Supabase Auth user UUID and cannot be auto-activated.",
        },
        { status: 400 }
      );
    }

    const baseCode = normalizeOrganizationCodeBase(application.organizationName);
    const maxAttempts = 5;
    let result:
      | {
          org: { id: string; name: string; code: string };
          user: { email: string };
        }
      | undefined;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        result = await prisma.$transaction(async (tx) => {
          const existingOrgs = await tx.organization.findMany({
            where: {
              code: { startsWith: baseCode },
            },
            select: { code: true },
          });
          const existingCodes = new Set(existingOrgs.map((o) => o.code));

          let candidateCode = baseCode;
          if (existingCodes.has(candidateCode)) {
            let suffix = 2;
            while (existingCodes.has(`${baseCode}-${suffix}`)) {
              suffix++;
            }
            candidateCode = `${baseCode}-${suffix}`;
          }

          const org = await tx.organization.create({
            data: {
              type: "COMPANY",
              status: "ACTIVE",
              name: application.organizationName,
              code: candidateCode,
              panVat: application.panVat,
              address: application.address,
              city: application.city,
              territory: application.territory,
              phone: companyMeta.companyPhone || application.applicantPhone,
              email: companyMeta.companyEmail || application.applicantEmail,
            },
          });

          await tx.organizationSettings.create({
            data: {
              organizationId: org.id,
              currency: companyMeta.currency || "NPR",
              timezone: companyMeta.timezone || "Asia/Kathmandu",
            },
          });

          const user = await tx.user.create({
            data: {
              id: adminMeta.supabaseUserId!,
              organizationId: org.id,
              role: "COMPANY_ADMIN",
              status: "ACTIVE",
              firstName:
                adminMeta.firstName ||
                application.applicantName.split(" ")[0] ||
                "Admin",
              lastName:
                adminMeta.lastName ||
                application.applicantName.split(" ").slice(1).join(" ") ||
                "User",
              email: (adminMeta.email || application.applicantEmail).toLowerCase(),
              phone: adminMeta.phone || application.applicantPhone,
              employeeCode: adminMeta.employeeCode || null,
            },
          });

          await tx.organizationApplication.update({
            where: { id },
            data: {
              status: "ACTIVATED",
              reviewNotes: notes || "Approved by Platform Admin.",
              reviewedById: auth.user.id,
              reviewedAt: new Date(),
              createdOrganizationId: org.id,
              activatedAt: new Date(),
            },
          });

          return { org, user };
        });
        break;
      } catch (txErr) {
        const prismaErr = txErr as { code?: string; meta?: { target?: unknown } };
        const target = prismaErr?.meta?.target;
        const isCodeTarget =
          (Array.isArray(target) && target.includes("code")) ||
          (typeof target === "string" && target.includes("code")) ||
          target === undefined;
        const isUniqueCodeCollision = prismaErr?.code === "P2002" && isCodeTarget;

        if (isUniqueCodeCollision && attempt < maxAttempts - 1) {
          continue;
        }
        throw txErr;
      }
    }

    if (!result) {
      throw new Error("Failed to generate a unique organization code.");
    }

    // A new organization and its settings row exist now. Clear the settings
    // cache so no earlier default read can stay cached for this organization.
    revalidateTag(COMPANY_SETTINGS_CACHE_TAG, "max");

    await recordPlatformAuditLog({
      actorUserId: auth.user.id,
      organizationId: result.org.id,
      action: "APPLICATION_APPROVED",
      entityType: "OrganizationApplication",
      entityId: id,
      metadata: {
        organizationName: result.org.name,
        organizationCode: result.org.code,
        adminEmail: result.user.email,
        notes: notes || null,
      },
      req: request,
    });

    await notifyUserIds([adminMeta.supabaseUserId!], {
      organizationId: result.org.id,
      type: "APPLICATION_STATUS",
      title: "Company account approved",
      message: `${result.org.name} is active. Sign in to start work.`,
      entityType: "OrganizationApplication",
      entityId: id,
    });

    await sendCompanyApplicationApprovedEmail({
      to: result.user.email,
      applicantName: application.applicantName,
      companyName: result.org.name,
      loginUrl: `${origin}/login`,
    });

    return NextResponse.json({
      success: true,
      status: "ACTIVATED",
      organizationId: result.org.id,
    });
  } catch (err) {
    console.error("[ReviewApplication] Error:", err);
    return NextResponse.json(
      { error: "Unable to process application review." },
      { status: 500 }
    );
  }
}
