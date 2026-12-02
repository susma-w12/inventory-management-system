import React from "react";
import { prisma } from "@/lib/prisma";
import {
  ApplicationsReviewClient,
  SerializedApplication,
} from "@/components/platform-admin/ApplicationsReviewClient";

export const dynamic = "force-dynamic";

export default async function PlatformAdminApplicationsPage() {
  const applications = await prisma.organizationApplication.findMany({
    where: { applicationType: "COMPANY_REGISTRATION" },
    orderBy: { submittedAt: "desc" },
    include: {
      reviewedBy: {
        select: { firstName: true, lastName: true },
      },
    },
  });

  const serialized: SerializedApplication[] = applications.map((app) => ({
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
    documentsJson:
      (app.documentsJson as SerializedApplication["documentsJson"]) ?? null,
  }));

  return <ApplicationsReviewClient initialApplications={serialized} />;
}
