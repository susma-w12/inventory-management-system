import React from "react";
import { prisma } from "@/lib/prisma";
import { DashboardOverview } from "@/components/platform-admin/DashboardOverview";

export const dynamic = "force-dynamic";

export default async function PlatformAdminDashboardPage() {
  const [
    totalCompanies,
    pendingApplications,
    approvedCompanies,
    rejectedApplications,
    totalDistributors,
    recentApplications,
    recentLogs,
  ] = await Promise.all([
    prisma.organization.count({
      where: { type: "COMPANY" },
    }),
    prisma.organizationApplication.count({
      where: {
        applicationType: "COMPANY_REGISTRATION",
        status: { in: ["SUBMITTED", "UNDER_REVIEW", "INFO_REQUESTED"] },
      },
    }),
    prisma.organization.count({
      where: { type: "COMPANY", status: "ACTIVE" },
    }),
    prisma.organizationApplication.count({
      where: {
        applicationType: "COMPANY_REGISTRATION",
        status: "REJECTED",
      },
    }),
    prisma.organization.count({
      where: { type: "DISTRIBUTOR" },
    }),
    prisma.organizationApplication.findMany({
      where: { applicationType: "COMPANY_REGISTRATION" },
      orderBy: { submittedAt: "desc" },
      take: 6,
      select: {
        id: true,
        organizationName: true,
        applicantName: true,
        applicantEmail: true,
        panVat: true,
        status: true,
        submittedAt: true,
      },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        actorUser: {
          select: { firstName: true, lastName: true, email: true },
        },
      },
    }),
  ]);

  return (
    <DashboardOverview
      metrics={{
        totalCompanies,
        pendingApplications,
        approvedCompanies,
        rejectedApplications,
        totalDistributors,
      }}
      recentApplications={recentApplications.map((app) => ({
        ...app,
        submittedAt: app.submittedAt.toISOString(),
      }))}
      recentActivities={recentLogs.map((log) => ({
        id: log.id,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        actorName: log.actorUser
          ? `${log.actorUser.firstName} ${log.actorUser.lastName}`.trim()
          : "System",
        actorEmail: log.actorUser?.email ?? null,
        createdAt: log.createdAt.toISOString(),
      }))}
    />
  );
}
