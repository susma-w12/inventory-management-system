import type { OrganizationType, UserRole } from "@/generated/prisma/enums";

export const ROLE_DASHBOARD_MAP: Record<UserRole, string> = {
  PLATFORM_ADMIN: "/platform-admin",
  COMPANY_ADMIN: "/company-admin",
  COMPANY_EMPLOYEE: "/company-admin",
  DISTRIBUTOR_ADMIN: "/distributor",
  DISTRIBUTOR_EMPLOYEE: "/distributor",
  SALESMAN: "/salesman",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  PLATFORM_ADMIN: "Platform Admin",
  COMPANY_ADMIN: "Company Admin",
  COMPANY_EMPLOYEE: "Company Staff",
  DISTRIBUTOR_ADMIN: "Distributor Admin",
  DISTRIBUTOR_EMPLOYEE: "Distributor Staff",
  SALESMAN: "Field Salesman",
};

export const ROLE_EXPECTED_ORG_TYPE: Record<UserRole, OrganizationType | null> = {
  PLATFORM_ADMIN: null,
  COMPANY_ADMIN: "COMPANY",
  COMPANY_EMPLOYEE: "COMPANY",
  DISTRIBUTOR_ADMIN: "DISTRIBUTOR",
  DISTRIBUTOR_EMPLOYEE: "DISTRIBUTOR",
  SALESMAN: "DISTRIBUTOR",
};

export function getDashboardPathForRole(role: UserRole): string {
  return ROLE_DASHBOARD_MAP[role] ?? "/login";
}

export function isRoleCompatibleWithOrg(
  role: UserRole,
  orgType: OrganizationType | null | undefined
): boolean {
  const expected = ROLE_EXPECTED_ORG_TYPE[role];
  if (expected === null) {
    return orgType == null;
  }
  return orgType === expected;
}
