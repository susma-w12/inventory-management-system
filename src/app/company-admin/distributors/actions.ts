"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { requireCompanyAdminContext } from "@/lib/company-admin/warehouses";
import {
  listCompanyDistributors,
  reactivateCompanyDistributorConnection,
  suspendCompanyDistributorConnection,
  type CompanyDistributorConnectionItem,
} from "@/lib/company-admin/distributors";
import {
  createSponsoredDistributorInvitation,
  listCompanyDistributorInvitations,
  resendDistributorInvitation,
  revokeDistributorInvitation,
  type CompanyDistributorInvitationItem,
} from "@/lib/company-admin/invitations";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import {
  isValidEmail,
  isValidNepalPhone,
  isValidPanVat,
} from "@/lib/validations/auth";

export type DistributorActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const suspendSchema = z.object({
  connectionId: z.string().uuid("Invalid distributor connection ID."),
  reason: z
    .string()
    .trim()
    .min(3, "Suspension reason must be at least 3 characters.")
    .max(500, "Suspension reason cannot exceed 500 characters."),
});

const reactivateSchema = z.object({
  connectionId: z.string().uuid("Invalid distributor connection ID."),
});

export async function refreshCompanyDistributorsAction(): Promise<
  DistributorActionResult<CompanyDistributorConnectionItem[]>
> {
  const ctx = await requireCompanyAdminContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  try {
    const items = await listCompanyDistributors(ctx.organizationId);
    return { ok: true, data: items };
  } catch (error) {
    console.error("[DistributorsAction] Failed to list distributors:", error);
    return { ok: false, error: "Failed to load distributor connections." };
  }
}

export async function suspendDistributorConnectionAction(input: {
  connectionId: string;
  reason: string;
}): Promise<DistributorActionResult<CompanyDistributorConnectionItem>> {
  const ctx = await requireCompanyAdminContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  const parsed = suspendSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid suspension request.",
    };
  }

  try {
    const result = await suspendCompanyDistributorConnection({
      actorUserId: ctx.user.id,
      organizationId: ctx.organizationId,
      connectionId: parsed.data.connectionId,
      reason: parsed.data.reason,
    });

    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    revalidatePath("/company-admin/distributors");
    return { ok: true, data: result.connection };
  } catch (error) {
    console.error("[DistributorsAction] Failed to suspend connection:", error);
    return { ok: false, error: "Failed to suspend distributor connection." };
  }
}

export async function reactivateDistributorConnectionAction(input: {
  connectionId: string;
}): Promise<DistributorActionResult<CompanyDistributorConnectionItem>> {
  const ctx = await requireCompanyAdminContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  const parsed = reactivateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid reactivation request.",
    };
  }

  try {
    const result = await reactivateCompanyDistributorConnection({
      actorUserId: ctx.user.id,
      organizationId: ctx.organizationId,
      connectionId: parsed.data.connectionId,
    });

    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    revalidatePath("/company-admin/distributors");
    return { ok: true, data: result.connection };
  } catch (error) {
    console.error("[DistributorsAction] Failed to reactivate connection:", error);
    return { ok: false, error: "Failed to reactivate distributor connection." };
  }
}

const createInvitationSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(2, "Business name must be at least 2 characters.")
    .max(150, "Business name cannot exceed 150 characters."),
  partnerCode: z
    .string()
    .trim()
    .max(32, "Partner code cannot exceed 32 characters.")
    .regex(
      /^[A-Za-z0-9_-]*$/,
      "Partner code may only contain letters, numbers, hyphens, and underscores."
    )
    .optional(),
  panVat: z
    .string()
    .trim()
    .refine(isValidPanVat, "Enter a valid 9-digit PAN/VAT number."),
  territory: z
    .string()
    .trim()
    .min(2, "Territory is required.")
    .max(100, "Territory cannot exceed 100 characters."),
  city: z
    .string()
    .trim()
    .min(2, "City is required.")
    .max(100, "City cannot exceed 100 characters."),
  address: z
    .string()
    .trim()
    .max(250, "Address cannot exceed 250 characters.")
    .optional(),
  adminFirstName: z
    .string()
    .trim()
    .min(1, "Administrator first name is required.")
    .max(80, "First name cannot exceed 80 characters."),
  adminLastName: z
    .string()
    .trim()
    .min(1, "Administrator last name is required.")
    .max(80, "Last name cannot exceed 80 characters."),
  adminEmail: z
    .string()
    .trim()
    .refine(isValidEmail, "Enter a valid administrator email address."),
  adminPhone: z
    .string()
    .trim()
    .refine(
      isValidNepalPhone,
      "Enter a valid Nepal phone number (e.g. 98XXXXXXXX)."
    ),
});

const invitationIdSchema = z.object({
  invitationId: z.string().uuid("Invalid invitation ID."),
});

async function resolveRequestOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
  const proto =
    hdrs.get("x-forwarded-proto") ||
    (host?.startsWith("localhost") || host?.startsWith("127.0.0.1")
      ? "http"
      : "https");
  if (host) {
    return `${proto}://${host}`;
  }
  return "http://localhost:3000";
}

export async function refreshDistributorInvitationsAction(): Promise<
  DistributorActionResult<CompanyDistributorInvitationItem[]>
> {
  const ctx = await requireCompanyAdminContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  try {
    const items = await listCompanyDistributorInvitations(ctx.organizationId);
    return { ok: true, data: items };
  } catch (error) {
    console.error("[DistributorsAction] Failed to list invitations:", error);
    return { ok: false, error: "Failed to load distributor invitations." };
  }
}

export async function createDistributorInvitationAction(input: {
  businessName: string;
  partnerCode?: string;
  panVat: string;
  territory: string;
  city: string;
  address?: string;
  adminFirstName: string;
  adminLastName: string;
  adminEmail: string;
  adminPhone: string;
}): Promise<
  DistributorActionResult<{
    invitation: CompanyDistributorInvitationItem;
    invitationUrl: string;
  }>
> {
  const ctx = await requireCompanyAdminContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  const parsed = createInvitationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid invitation details.",
    };
  }

  try {
    const rate = await consumeRateLimit({
      key: `dist-invite-create:${ctx.organizationId}:${ctx.user.id}`,
      maxRequests: 20,
      windowMs: 60 * 60 * 1000,
    });
    if (!rate.allowed) {
      return {
        ok: false,
        error: `Too many invitations created. Please try again in ${rate.retryAfterSeconds} seconds.`,
      };
    }

    const origin = await resolveRequestOrigin();
    const result = await createSponsoredDistributorInvitation({
      actorUserId: ctx.user.id,
      organizationId: ctx.organizationId,
      origin,
      input: parsed.data,
    });

    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    revalidatePath("/company-admin/distributors");
    return { ok: true, data: result.data };
  } catch (error) {
    console.error("[DistributorsAction] Failed to create invitation:", error);
    return { ok: false, error: "Failed to create distributor invitation." };
  }
}

export async function revokeDistributorInvitationAction(input: {
  invitationId: string;
}): Promise<DistributorActionResult<CompanyDistributorInvitationItem>> {
  const ctx = await requireCompanyAdminContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  const parsed = invitationIdSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid invitation ID.",
    };
  }

  try {
    const result = await revokeDistributorInvitation({
      actorUserId: ctx.user.id,
      organizationId: ctx.organizationId,
      invitationId: parsed.data.invitationId,
    });

    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    revalidatePath("/company-admin/distributors");
    return { ok: true, data: result.data };
  } catch (error) {
    console.error("[DistributorsAction] Failed to revoke invitation:", error);
    return { ok: false, error: "Failed to revoke distributor invitation." };
  }
}

export async function resendDistributorInvitationAction(input: {
  invitationId: string;
}): Promise<
  DistributorActionResult<{
    invitation: CompanyDistributorInvitationItem;
    invitationUrl: string;
  }>
> {
  const ctx = await requireCompanyAdminContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  const parsed = invitationIdSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid invitation ID.",
    };
  }

  try {
    const rate = await consumeRateLimit({
      key: `dist-invite-resend:${ctx.organizationId}:${ctx.user.id}`,
      maxRequests: 20,
      windowMs: 60 * 60 * 1000,
    });
    if (!rate.allowed) {
      return {
        ok: false,
        error: `Too many resend requests. Please try again in ${rate.retryAfterSeconds} seconds.`,
      };
    }

    const origin = await resolveRequestOrigin();
    const result = await resendDistributorInvitation({
      actorUserId: ctx.user.id,
      organizationId: ctx.organizationId,
      origin,
      invitationId: parsed.data.invitationId,
    });

    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    revalidatePath("/company-admin/distributors");
    return { ok: true, data: result.data };
  } catch (error) {
    console.error("[DistributorsAction] Failed to resend invitation:", error);
    return { ok: false, error: "Failed to resend distributor invitation." };
  }
}
