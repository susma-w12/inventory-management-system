import type { OrganizationType, UserRole } from "@/generated/prisma/enums";

export const SUPPORTED_ROLES = [
  "PLATFORM_ADMIN",
  "COMPANY_ADMIN",
  "DISTRIBUTOR_ADMIN",
  "SALESMAN",
] as const;

export type SupportedUserRole = (typeof SUPPORTED_ROLES)[number];

export function isSupportedRole(role: string): role is SupportedUserRole {
  return (SUPPORTED_ROLES as readonly string[]).includes(role);
}

export const ROLE_DASHBOARD_MAP: Record<SupportedUserRole, string> = {
  PLATFORM_ADMIN: "/platform-admin",
  COMPANY_ADMIN: "/company-admin",
  DISTRIBUTOR_ADMIN: "/distributor",
  SALESMAN: "/salesman",
};

export const ROLE_LABELS: Record<SupportedUserRole, string> = {
  PLATFORM_ADMIN: "Platform Admin",
  COMPANY_ADMIN: "Company Admin",
  DISTRIBUTOR_ADMIN: "Distributor Admin",
  SALESMAN: "Field Salesman",
};

export const ROLE_EXPECTED_ORG_TYPE: Record<
  SupportedUserRole,
  OrganizationType | null
> = {
  PLATFORM_ADMIN: null,
  COMPANY_ADMIN: "COMPANY",
  DISTRIBUTOR_ADMIN: "DISTRIBUTOR",
  SALESMAN: "DISTRIBUTOR",
};

export function getRoleLabel(role: UserRole): string {
  if (!isSupportedRole(role)) {
    return role;
  }
  return ROLE_LABELS[role];
}

export function getDashboardPathForRole(role: UserRole): string {
  if (!isSupportedRole(role)) {
    return "/login";
  }
  return ROLE_DASHBOARD_MAP[role];
}

export function resolveSafeRedirectForRole(
  role: UserRole,
  nextPath: string | null | undefined
): string {
  const roleHome = getDashboardPathForRole(role);
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return roleHome;
  }
  const pathname = nextPath.split(/[?#]/)[0];
  if (pathname === roleHome || pathname.startsWith(`${roleHome}/`)) {
    return nextPath;
  }
  return roleHome;
}

export function isRoleCompatibleWithOrg(
  role: UserRole,
  orgType: OrganizationType | null | undefined
): boolean {
  if (!isSupportedRole(role)) {
    return false;
  }
  const expected = ROLE_EXPECTED_ORG_TYPE[role];
  if (expected === null) {
    return orgType == null;
  }
  return orgType === expected;
}
