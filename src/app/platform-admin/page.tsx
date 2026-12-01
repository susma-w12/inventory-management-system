import React from "react";
import { prisma } from "@/lib/prisma";
import { ApplicationsReviewClient } from "@/components/platform-admin/ApplicationsReviewClient";

export const dynamic = "force-dynamic";

export default async function PlatformAdminPage() {
  const applications = await prisma.organizationApplication.findMany({
    where: {
      applicationType: "COMPANY_REGISTRATION",
    },
    orderBy: { submittedAt: "desc" },
    select: {
      id: true,
      status: true,
      organizationName: true,
      panVat: true,
      address: true,
      city: true,
      territory: true,
      applicantName: true,
      applicantEmail: true,
      applicantPhone: true,
      documentsJson: true,
      rejectionReason: true,
      submittedAt: true,
    },
  });

  const serialized = applications.map((app) => ({
    ...app,
    submittedAt: app.submittedAt.toISOString(),
  }));

  return <ApplicationsReviewClient initialApplications={serialized} />;
}
