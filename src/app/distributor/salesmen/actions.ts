"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { requireDistributorAdminContext } from "@/lib/distributor/warehouses";
import {
  createSalesmanInvitation,
  listDistributorSalesmenData,
  resendSalesmanInvitation,
  revokeSalesmanInvitation,
  saveDistributorSalesmanAssignments,
  updateDistributorSalesman,
  type CreateSalesmanInvitationInput,
  type DistributorSalesmenDirectoryData,
  type SaveSalesmanRouteAssignmentsInput,
  type UpdateSalesmanInput,
} from "@/lib/distributor/salesmen";

async function resolveOriginFromHeaders(): Promise<string> {
  const hdrs = await headers();
  const proto = hdrs.get("x-forwarded-proto") ?? "http";
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host");
  if (host) {
    return `${proto}://${host}`;
  }
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

export async function inviteSalesmanAction(
  input: CreateSalesmanInvitationInput
): Promise<
  | {
      ok: true;
      data: {
        directory: DistributorSalesmenDirectoryData;
        invitationUrl: string;
        emailSent: boolean;
        salesmanCode: string;
        email: string;
      };
    }
  | { ok: false; error: string }
> {
  const ctx = await requireDistributorAdminContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  const origin = await resolveOriginFromHeaders();
  const result = await createSalesmanInvitation({
    actorUserId: ctx.user.id,
    organizationId: ctx.organizationId,
    distributorName: ctx.user.organization?.name ?? "Distributor",
    origin,
    input,
  });

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidatePath("/distributor/salesmen");
  const directory = await listDistributorSalesmenData(ctx.organizationId);

  return {
    ok: true,
    data: {
      directory,
      invitationUrl: result.data.invitationUrl,
      emailSent: result.data.emailSent,
      salesmanCode: result.data.invitation.salesmanCode,
      email: result.data.invitation.email,
    },
  };
}

export async function resendSalesmanInvitationAction(
  invitationId: string
): Promise<
  | {
      ok: true;
      data: {
        directory: DistributorSalesmenDirectoryData;
        invitationUrl: string;
        emailSent: boolean;
      };
    }
  | { ok: false; error: string }
> {
  const ctx = await requireDistributorAdminContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  const origin = await resolveOriginFromHeaders();
  const result = await resendSalesmanInvitation({
    actorUserId: ctx.user.id,
    organizationId: ctx.organizationId,
    distributorName: ctx.user.organization?.name ?? "Distributor",
    invitationId,
    origin,
  });

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidatePath("/distributor/salesmen");
  const directory = await listDistributorSalesmenData(ctx.organizationId);

  return {
    ok: true,
    data: {
      directory,
      invitationUrl: result.data.invitationUrl,
      emailSent: result.data.emailSent,
    },
  };
}

export async function revokeSalesmanInvitationAction(
  invitationId: string
): Promise<
  | { ok: true; data: { directory: DistributorSalesmenDirectoryData } }
  | { ok: false; error: string }
> {
  const ctx = await requireDistributorAdminContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  const result = await revokeSalesmanInvitation({
    actorUserId: ctx.user.id,
    organizationId: ctx.organizationId,
    invitationId,
  });

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidatePath("/distributor/salesmen");
  const directory = await listDistributorSalesmenData(ctx.organizationId);

  return { ok: true, data: { directory } };
}

export async function updateSalesmanAction(
  salesmanUserId: string,
  input: UpdateSalesmanInput
): Promise<
  | { ok: true; data: { directory: DistributorSalesmenDirectoryData } }
  | { ok: false; error: string }
> {
  const ctx = await requireDistributorAdminContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  const result = await updateDistributorSalesman({
    actorUserId: ctx.user.id,
    organizationId: ctx.organizationId,
    salesmanUserId,
    input,
  });

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidatePath("/distributor/salesmen");
  const directory = await listDistributorSalesmenData(ctx.organizationId);

  return { ok: true, data: { directory } };
}

export async function saveSalesmanRouteAssignmentsAction(
  input: SaveSalesmanRouteAssignmentsInput
): Promise<
  | {
      ok: true;
      data: {
        directory: DistributorSalesmenDirectoryData;
        summary: {
          salesmanId: string;
          assignedBeatCount: number;
          assignedRetailerCount: number;
          reassignedCount: number;
          unassignedCount: number;
        };
      };
    }
  | { ok: false; error: string }
> {
  const ctx = await requireDistributorAdminContext();
  if (!ctx.ok) {
    return { ok: false, error: ctx.error };
  }

  const result = await saveDistributorSalesmanAssignments({
    actorUserId: ctx.user.id,
    organizationId: ctx.organizationId,
    input,
  });

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  revalidatePath("/distributor/salesmen");
  revalidatePath("/salesman/retailers");
  const directory = await listDistributorSalesmenData(ctx.organizationId);

  return {
    ok: true,
    data: {
      directory,
      summary: result.data,
    },
  };
}
