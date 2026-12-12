import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { buildOrganizationLogoUrl } from "@/lib/organization-logo";
import type { AuthUserProfile } from "@/lib/auth/session";

export interface SalesmanPortalProfileData {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  salesmanCode: string;
  phone: string;
  email: string;
  assignedBeat: string;
  distributorName: string;
  distributorCode: string;
  distributorLogoUrl: string | null;
  distributorLocation: string;
  distributorPhone: string;
  joinedDate: string;
  ordersThisMonth: number;
  totalCasesBooked: number;
}

// Cached per request so the salesman layout and the page share one set of reads.
export const getSalesmanPortalProfile = cache(
  async (authUser: AuthUserProfile): Promise<SalesmanPortalProfileData> => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [dbUser, org, monthlyOrders] = await Promise.all([
    prisma.user.findUnique({
      where: { id: authUser.id },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        employeeCode: true,
        createdAt: true,
        salesmanProfile: {
          select: {
            salesmanCode: true,
            dateJoined: true,
            assignedBeat: {
              select: { name: true },
            },
          },
        },
        beatAssignments: {
          where: {
            beat: { status: "ACTIVE" },
          },
          select: {
            beat: {
              select: { name: true },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    }),
    authUser.organizationId
      ? prisma.organization.findUnique({
          where: { id: authUser.organizationId },
          select: {
            name: true,
            code: true,
            address: true,
            city: true,
            phone: true,
            logoStoragePath: true,
          },
        })
      : Promise.resolve(null),
    authUser.organizationId
      ? prisma.retailerOrder.findMany({
          where: {
            organizationId: authUser.organizationId,
            salesmanId: authUser.id,
            orderDate: { gte: startOfMonth },
            status: { not: "CANCELLED" },
          },
          select: { totalCases: true },
        })
      : Promise.resolve([]),
  ]);

  const firstName = dbUser?.firstName ?? authUser.firstName;
  const lastName = dbUser?.lastName ?? authUser.lastName;
  const fullName = [firstName, lastName]
    .filter((p) => p && p !== "-")
    .join(" ")
    .trim();

  const locationParts = [org?.address, org?.city].filter(Boolean);
  const totalCases = monthlyOrders.reduce(
    (sum, o) => sum + Number(o.totalCases),
    0
  );

  return {
    id: authUser.id,
    name: fullName || authUser.email,
    firstName,
    lastName,
    salesmanCode:
      dbUser?.salesmanProfile?.salesmanCode ??
      dbUser?.employeeCode ??
      authUser.employeeCode ??
      "SM-000",
    phone: dbUser?.phone ?? authUser.phone ?? "—",
    email: dbUser?.email ?? authUser.email,
    assignedBeat:
      dbUser?.beatAssignments && dbUser.beatAssignments.length > 0
        ? dbUser.beatAssignments.map((b) => b.beat.name).join(", ")
        : dbUser?.salesmanProfile?.assignedBeat?.name ?? "Unassigned",
    distributorName: org?.name ?? authUser.organization?.name ?? "Distributor",
    distributorCode: org?.code ?? authUser.organization?.code ?? "—",
    distributorLogoUrl:
      buildOrganizationLogoUrl(org?.logoStoragePath) ??
      authUser.organization?.logoUrl ??
      null,
    distributorLocation:
      locationParts.length > 0 ? locationParts.join(", ") : "—",
    distributorPhone: org?.phone ?? "—",
    joinedDate: (
      dbUser?.salesmanProfile?.dateJoined ??
      dbUser?.createdAt ??
      new Date()
    )
      .toISOString()
      .split("T")[0],
    ordersThisMonth: monthlyOrders.length,
    totalCasesBooked: Math.round(totalCases),
  };
  }
);
