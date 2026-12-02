import React from "react";
import { prisma } from "@/lib/prisma";
import {
  DistributorsClient,
  SerializedDistributor,
} from "@/components/platform-admin/DistributorsClient";

export const dynamic = "force-dynamic";

export default async function PlatformAdminDistributorsPage() {
  const [distributors, companies] = await Promise.all([
    prisma.organization.findMany({
      where: { type: "DISTRIBUTOR" },
      orderBy: { createdAt: "desc" },
      include: {
        distributorConnections: {
          include: {
            company: {
              select: { id: true, name: true, code: true },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        users: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            status: true,
          },
          orderBy: { createdAt: "asc" },
        },
      },
    }),
    prisma.organization.findMany({
      where: { type: "COMPANY" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const serialized: SerializedDistributor[] = distributors.map((d) => ({
    id: d.id,
    name: d.name,
    code: d.code,
    panVat: d.panVat,
    email: d.email,
    phone: d.phone,
    address: d.address,
    city: d.city,
    territory: d.territory,
    status: d.status,
    createdAt: d.createdAt.toISOString(),
    parentCompanies: d.distributorConnections.map((conn) => ({
      connectionId: conn.id,
      companyId: conn.company.id,
      companyName: conn.company.name,
      companyCode: conn.company.code,
      connectionStatus: conn.status,
      isSponsored: conn.isSponsored,
    })),
    users: d.users,
  }));

  return (
    <DistributorsClient
      initialDistributors={serialized}
      companyOptions={companies}
    />
  );
}
