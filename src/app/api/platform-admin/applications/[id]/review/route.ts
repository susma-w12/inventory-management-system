import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import {
  sendCompanyApplicationApprovedEmail,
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
    const action = body?.action as "APPROVE" | "REJECT";
    const notes = typeof body?.notes === "string" ? body.notes.trim() : "";

    if (action !== "APPROVE" && action !== "REJECT") {
      return NextResponse.json(
        { error: "Action must be APPROVE or REJECT." },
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

      await recordPlatformAuditLog({
        actorUserId: auth.user.id,
        action: "APPLICATION_REJECTED",
        entityType: "OrganizationApplication",
        entityId: id,
        metadata: {
          organizationName: application.organizationName,
          applicantEmail: application.applicantEmail,
          reason: notes,
        },
        req: request,
      });

      await sendCompanyApplicationRejectedEmail({
        to: application.applicantEmail,
        applicantName: application.applicantName,
        companyName: application.organizationName,
        reason: notes,
      });

      return NextResponse.json({ success: true, status: "REJECTED" });
    }

    // APPROVE: Create Organization, OrganizationSettings, and Company Admin User atomically
    const payload = (application.documentsJson ?? {}) as ApplicationJsonPayload;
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
