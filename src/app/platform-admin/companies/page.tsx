import React from "react";
import { prisma } from "@/lib/prisma";
import {
  CompaniesClient,
  SerializedCompany,
} from "@/components/platform-admin/CompaniesClient";

export const dynamic = "force-dynamic";

export default async function PlatformAdminCompaniesPage() {
  const companies = await prisma.organization.findMany({
    where: { type: "COMPANY" },
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: {
          users: true,
          warehouses: true,
          products: true,
          retailerOrders: true,
          invoices: true,
        },
      },
      users: {
        where: { role: "COMPANY_ADMIN" },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          role: true,
          status: true,
        },
      },
      companyConnections: {
        include: {
          distributor: {
            select: { id: true, name: true, code: true },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  const serialized: SerializedCompany[] = companies.map((c) => ({
    id: c.id,
    name: c.name,
    code: c.code,
    panVat: c.panVat,
    email: c.email,
    phone: c.phone,
    address: c.address,
    city: c.city,
    territory: c.territory,
    status: c.status,
    createdAt: c.createdAt.toISOString(),
    totalUsers: c._count.users,
    operationalSummary: {
      warehouses: c._count.warehouses,
      products: c._count.products,
      retailerOrders: c._count.retailerOrders,
      invoices: c._count.invoices,
    },
    admins: c.users,
    distributors: c.companyConnections.map((conn) => ({
      connectionId: conn.id,
      distributorId: conn.distributor.id,
      distributorName: conn.distributor.name,
      distributorCode: conn.distributor.code,
      connectionStatus: conn.status,
      isSponsored: conn.isSponsored,
    })),
  }));

  return <CompaniesClient initialCompanies={serialized} />;
}
