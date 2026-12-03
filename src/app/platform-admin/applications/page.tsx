import React from "react";
import { prisma } from "@/lib/prisma";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  ApplicationsReviewClient,
  SerializedApplication,
} from "@/components/platform-admin/ApplicationsReviewClient";

export const dynamic = "force-dynamic";

export default async function PlatformAdminApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id: initialSelectedId } = await searchParams;

  const [applications, organizations, users] = await Promise.all([
    prisma.organizationApplication.findMany({
      where: { applicationType: "COMPANY_REGISTRATION" },
      orderBy: { submittedAt: "desc" },
      include: {
        reviewedBy: {
          select: { firstName: true, lastName: true },
        },
      },
    }),
    prisma.organization.findMany({
      select: { id: true, name: true, panVat: true, email: true },
    }),
    prisma.user.findMany({
      select: { id: true, email: true },
    }),
  ]);

  const orgByPan = new Map<string, string>();
  const orgByEmail = new Map<string, string>();
  for (const org of organizations) {
    if (org.panVat) orgByPan.set(org.panVat.trim().toLowerCase(), org.name);
    if (org.email) orgByEmail.set(org.email.trim().toLowerCase(), org.name);
  }

  const userEmailSet = new Set(
    users.map((u) => u.email.trim().toLowerCase())
  );

  const appCountByPan = new Map<string, number>();
  const appCountByEmail = new Map<string, number>();
  for (const app of applications) {
    if (app.panVat) {
      const key = app.panVat.trim().toLowerCase();
      appCountByPan.set(key, (appCountByPan.get(key) ?? 0) + 1);
    }
    const emailKey = app.applicantEmail.trim().toLowerCase();
    appCountByEmail.set(emailKey, (appCountByEmail.get(emailKey) ?? 0) + 1);
  }

  const supabaseAdmin = createSupabaseAdminClient();
  const emailVerifiedMap = new Map<string, boolean | null>();

  await Promise.all(
    applications.map(async (app) => {
      const json = app.documentsJson as {
        adminAccount?: { supabaseUserId?: string };
      } | null;
      const uid = json?.adminAccount?.supabaseUserId;
      if (!uid) {
        emailVerifiedMap.set(app.id, null);
        return;
      }
      try {
        const { data, error } = await supabaseAdmin.auth.admin.getUserById(uid);
        if (error || !data?.user) {
          emailVerifiedMap.set(app.id, null);
          return;
        }
        emailVerifiedMap.set(app.id, Boolean(data.user.email_confirmed_at));
      } catch {
        emailVerifiedMap.set(app.id, null);
      }
    })
  );

  const serialized: SerializedApplication[] = applications.map((app) => {
    const warnings: string[] = [];
    const panKey = app.panVat?.trim().toLowerCase() ?? "";
    const emailKey = app.applicantEmail.trim().toLowerCase();
    const isPending =
      app.status === "SUBMITTED" ||
      app.status === "UNDER_REVIEW" ||
      app.status === "INFO_REQUESTED";

    if (isPending) {
      if (panKey && orgByPan.has(panKey)) {
        warnings.push(
          `PAN/VAT "${app.panVat}" is already registered to ${orgByPan.get(panKey)}.`
        );
      }
      if (panKey && (appCountByPan.get(panKey) ?? 0) > 1) {
        warnings.push(
          `Multiple company applications exist with PAN/VAT "${app.panVat}".`
        );
      }
      if (userEmailSet.has(emailKey)) {
        warnings.push(
          `Applicant email "${app.applicantEmail}" already belongs to an active/existing user account.`
        );
      } else if (orgByEmail.has(emailKey)) {
        warnings.push(
          `Email "${app.applicantEmail}" matches existing organization ${orgByEmail.get(emailKey)}.`
        );
      }
      if ((appCountByEmail.get(emailKey) ?? 0) > 1) {
        warnings.push(
          `Multiple applications have been submitted with email "${app.applicantEmail}".`
        );
      }
    }

    return {
      id: app.id,
      organizationName: app.organizationName,
      panVat: app.panVat,
      applicantName: app.applicantName,
      applicantEmail: app.applicantEmail,
      applicantPhone: app.applicantPhone,
      city: app.city,
      address: app.address,
      territory: app.territory,
      status: app.status,
      submittedAt: app.submittedAt.toISOString(),
      reviewedAt: app.reviewedAt ? app.reviewedAt.toISOString() : null,
      reviewedByName: app.reviewedBy
        ? `${app.reviewedBy.firstName} ${app.reviewedBy.lastName}`.trim()
        : null,
      reviewNotes: app.reviewNotes,
      rejectionReason: app.rejectionReason,
      infoRequestedMessage: app.infoRequestedMessage,
      emailVerified: emailVerifiedMap.get(app.id) ?? null,
      duplicateWarnings: warnings,
      documentsJson:
        (app.documentsJson as SerializedApplication["documentsJson"]) ?? null,
    };
  });

  return (
    <ApplicationsReviewClient
      initialApplications={serialized}
      initialSelectedId={initialSelectedId ?? null}
    />
  );
}
