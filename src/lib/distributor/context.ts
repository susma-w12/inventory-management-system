import { prisma } from "@/lib/prisma";
import { requireDistributorAdminContext } from "@/lib/distributor/warehouses";
import type { AuthUserProfile } from "@/lib/auth/session";

export interface DistributorEcosystemContext {
  user: AuthUserProfile;
  organizationId: string;
  distributorOrg: {
    id: string;
    code: string;
    name: string;
    legalName: string | null;
    panVat: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    city: string | null;
    territory: string | null;
  };
  sponsoringCompany: {
    id: string;
    code: string;
    name: string;
    legalName: string | null;
    panVat: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    city: string | null;
  };
  connection: {
    id: string;
    companyId: string;
    distributorId: string;
    distributorCodeForCompany: string | null;
    allowPrimaryOrdering: boolean;
    allowDirectDispatch: boolean;
    allowCompanyViewOwnProductStock: boolean;
  };
}

/**
 * Enforces that the authenticated user is an active DISTRIBUTOR_ADMIN
 * belonging to an active DISTRIBUTOR organization with EXACTLY ONE active
 * sponsoring CompanyDistributorConnection to an active COMPANY organization.
 */
export async function requireDistributorEcosystemContext(): Promise<
  | { ok: true; data: DistributorEcosystemContext }
  | { ok: false; error: string }
> {
  const auth = await requireDistributorAdminContext();
  if (!auth.ok) {
    return auth;
  }

  const [distributorOrg, activeConnections] = await Promise.all([
    prisma.organization.findUnique({
      where: { id: auth.organizationId },
      select: {
        id: true,
        code: true,
        name: true,
        legalName: true,
        panVat: true,
        email: true,
        phone: true,
        address: true,
        city: true,
        territory: true,
        status: true,
        type: true,
      },
    }),
    prisma.companyDistributorConnection.findMany({
      where: {
        distributorId: auth.organizationId,
        status: "ACTIVE",
        company: {
          type: "COMPANY",
          status: "ACTIVE",
        },
      },
      select: {
        id: true,
        companyId: true,
        distributorId: true,
        distributorCodeForCompany: true,
        allowPrimaryOrdering: true,
        allowDirectDispatch: true,
        allowCompanyViewOwnProductStock: true,
        company: {
          select: {
            id: true,
            code: true,
            name: true,
            legalName: true,
            panVat: true,
            email: true,
            phone: true,
            address: true,
            city: true,
          },
        },
      },
    }),
  ]);

  if (
    !distributorOrg ||
    distributorOrg.type !== "DISTRIBUTOR" ||
    distributorOrg.status !== "ACTIVE"
  ) {
    return {
      ok: false,
      error: "No active distributor organization found.",
    };
  }

  if (activeConnections.length === 0) {
    return {
      ok: false,
      error:
        "No active sponsoring company connection was found for your distributor organization.",
    };
  }

  if (activeConnections.length > 1) {
    return {
      ok: false,
      error:
        "Multiple active sponsoring company connections detected. Each distributor must belong to exactly one sponsoring company. Please contact Platform Support.",
    };
  }

  const conn = activeConnections[0];

  return {
    ok: true,
    data: {
      user: auth.user,
      organizationId: auth.organizationId,
      distributorOrg: {
        id: distributorOrg.id,
        code: distributorOrg.code,
        name: distributorOrg.name,
        legalName: distributorOrg.legalName,
        panVat: distributorOrg.panVat,
        email: distributorOrg.email,
        phone: distributorOrg.phone,
        address: distributorOrg.address,
        city: distributorOrg.city,
        territory: distributorOrg.territory,
      },
      sponsoringCompany: conn.company,
      connection: {
        id: conn.id,
        companyId: conn.companyId,
        distributorId: conn.distributorId,
        distributorCodeForCompany: conn.distributorCodeForCompany,
        allowPrimaryOrdering: conn.allowPrimaryOrdering,
        allowDirectDispatch: conn.allowDirectDispatch,
        allowCompanyViewOwnProductStock: conn.allowCompanyViewOwnProductStock,
      },
    },
  };
}
