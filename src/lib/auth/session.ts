import { cache } from "react";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import type {
  OrganizationStatus,
  OrganizationType,
  UserRole,
  UserStatus,
} from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { buildOrganizationLogoUrl } from "@/lib/organization-logo";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getDashboardPathForRole, isRoleCompatibleWithOrg } from "./roles";

export interface AuthOrganization {
  id: string;
  name: string;
  code: string;
  type: OrganizationType;
  status: OrganizationStatus;
  panVat: string | null;
  logoUrl: string | null;
}

export interface AuthUserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  employeeCode: string | null;
  role: UserRole;
  status: UserStatus;
  organizationId: string | null;
  organization: AuthOrganization | null;
}

export type AuthFailureReason =
  | "OK"
  | "UNAUTHENTICATED"
  | "PENDING_APPROVAL"
  | "ACCOUNT_DISABLED"
  | "ORG_NOT_ACTIVE"
  | "ROLE_MISMATCH";

export interface AuthContext {
  authenticated: boolean;
  emailVerified: boolean;
  supabaseUser: SupabaseUser | null;
  user: AuthUserProfile | null;
  reason: AuthFailureReason;
  pendingApplicationId?: string;
}

export async function resolveAuthContextForSupabaseUser(
  supabaseUser: SupabaseUser | null
): Promise<AuthContext> {
  if (!supabaseUser) {
    return {
      authenticated: false,
      emailVerified: false,
      supabaseUser: null,
      user: null,
      reason: "UNAUTHENTICATED",
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: supabaseUser.id },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      employeeCode: true,
      role: true,
      status: true,
      organizationId: true,
      organization: {
        select: {
          id: true,
          name: true,
          code: true,
          type: true,
          status: true,
          panVat: true,
          logoStoragePath: true,
        },
      },
    },
  });

  if (!dbUser) {
    // Check if the user has a pending company registration application
    const pendingApp = supabaseUser.email
      ? await prisma.organizationApplication.findFirst({
          where: {
            applicantEmail: supabaseUser.email.toLowerCase(),
            status: {
              in: ["SUBMITTED", "UNDER_REVIEW", "INFO_REQUESTED", "APPROVED", "REJECTED"],
            },
          },
          orderBy: { submittedAt: "desc" },
          select: { id: true },
        })
      : null;

    return {
      authenticated: true,
      emailVerified: true,
      supabaseUser,
      user: null,
      reason: "PENDING_APPROVAL",
      pendingApplicationId: pendingApp?.id,
    };
  }

  const userProfile: AuthUserProfile = {
    id: dbUser.id,
    email: dbUser.email,
    firstName: dbUser.firstName,
    lastName: dbUser.lastName,
    phone: dbUser.phone,
    employeeCode: dbUser.employeeCode,
    role: dbUser.role,
    status: dbUser.status,
    organizationId: dbUser.organizationId,
    organization: dbUser.organization
      ? {
          id: dbUser.organization.id,
          name: dbUser.organization.name,
          code: dbUser.organization.code,
          type: dbUser.organization.type,
          status: dbUser.organization.status,
          panVat: dbUser.organization.panVat,
          logoUrl: buildOrganizationLogoUrl(dbUser.organization.logoStoragePath),
        }
      : null,
  };

  if (dbUser.status === "DISABLED") {
    return {
      authenticated: true,
      emailVerified: true,
      supabaseUser,
      user: userProfile,
      reason: "ACCOUNT_DISABLED",
    };
  }

  if (dbUser.status === "PENDING_ACTIVATION") {
    return {
      authenticated: true,
      emailVerified: true,
      supabaseUser,
      user: userProfile,
      reason: "PENDING_APPROVAL",
    };
  }

  if (dbUser.role !== "PLATFORM_ADMIN") {
    if (!dbUser.organization || dbUser.organization.status !== "ACTIVE") {
      return {
        authenticated: true,
        emailVerified: true,
        supabaseUser,
        user: userProfile,
        reason: "ORG_NOT_ACTIVE",
      };
    }
  }

  if (!isRoleCompatibleWithOrg(dbUser.role, dbUser.organization?.type)) {
    return {
      authenticated: true,
      emailVerified: true,
      supabaseUser,
      user: userProfile,
      reason: "ROLE_MISMATCH",
    };
  }

  return {
    authenticated: true,
    emailVerified: true,
    supabaseUser,
    user: userProfile,
    reason: "OK",
  };
}

export const getAuthContext = cache(async (): Promise<AuthContext> => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user: supabaseUser },
    error,
  } = await supabase.auth.getUser();

  if (error || !supabaseUser) {
    return resolveAuthContextForSupabaseUser(null);
  }

  return resolveAuthContextForSupabaseUser(supabaseUser);
});

export async function requireAuth(allowedRoles?: UserRole[]): Promise<AuthUserProfile> {
  const ctx = await getAuthContext();

  if (!ctx.authenticated) {
    redirect("/login");
  }

  if (ctx.reason === "PENDING_APPROVAL" || ctx.reason === "ORG_NOT_ACTIVE") {
    redirect("/pending-approval");
  }

  if (ctx.reason === "ACCOUNT_DISABLED" || ctx.reason === "ROLE_MISMATCH" || !ctx.user) {
    redirect("/login?error=account_disabled");
  }

  if (allowedRoles && !allowedRoles.includes(ctx.user.role)) {
    redirect(getDashboardPathForRole(ctx.user.role));
  }

  return ctx.user;
}

/** The error answer for an API route: 401 when signed out, 403 otherwise. */
export function apiAuthFailure(ctx: AuthContext): NextResponse {
  if (!ctx.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json(
    { error: "Account is not active or verified", reason: ctx.reason },
    { status: 403 }
  );
}

export async function requireApiAuth(allowedRoles?: UserRole[]): Promise<
  | { ok: true; user: AuthUserProfile }
  | { ok: false; response: NextResponse }
> {
  const ctx = await getAuthContext();

  if (ctx.reason !== "OK" || !ctx.user) {
    return { ok: false, response: apiAuthFailure(ctx) };
  }

  if (allowedRoles && !allowedRoles.includes(ctx.user.role)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return { ok: true, user: ctx.user };
}

export async function syncUserLoginMetadata(
  userId: string,
  emailVerifiedAt?: string | null
) {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        lastLoginAt: new Date(),
        lastActiveAt: new Date(),
        ...(emailVerifiedAt ? { emailVerifiedAt: new Date(emailVerifiedAt) } : {}),
      },
    });
  } catch (err) {
    // User record may not exist yet (e.g. pending company application)
    console.error("[Auth] Failed to sync user login metadata:", err);
  }
}
