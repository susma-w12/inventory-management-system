import type { RecordStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { getAuthContext, type AuthUserProfile } from "@/lib/auth/session";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { isValidNepalPhone } from "@/lib/validations/auth";

export interface DistributorWarehouseItem {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  type: "DISTRIBUTOR_GODOWN";
  address: string;
  city: string | null;
  capacityCases: number | null;
  supervisorName: string | null;
  supervisorContact: string | null;
  isSystem: boolean;
  status: RecordStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DistributorWarehouseMutationPayload {
  name: string;
  code: string;
  city: string;
  address: string;
  capacityCases: number;
  supervisorName?: string | null;
  supervisorContact?: string | null;
  status: "ACTIVE" | "INACTIVE";
}

export interface DistributorWarehouseActionResult<
  T = DistributorWarehouseItem,
> {
  ok: boolean;
  data?: T;
  error?: string;
}

const WAREHOUSE_SELECT = {
  id: true,
  organizationId: true,
  code: true,
  name: true,
  type: true,
  address: true,
  city: true,
  capacityCases: true,
  supervisorName: true,
  supervisorContact: true,
  isSystem: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const;

interface WarehouseRow {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  type: string;
  address: string;
  city: string | null;
  capacityCases: number | null;
  supervisorName: string | null;
  supervisorContact: string | null;
  isSystem: boolean;
  status: RecordStatus;
  createdAt: Date;
  updatedAt: Date;
}

const WAREHOUSE_CODE_REGEX = /^[A-Z0-9_-]{2,32}$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function serializeWarehouse(row: WarehouseRow): DistributorWarehouseItem {
  return {
    id: row.id,
    organizationId: row.organizationId,
    code: row.code,
    name: row.name,
    type: "DISTRIBUTOR_GODOWN",
    address: row.address,
    city: row.city,
    capacityCases: row.capacityCases,
    supervisorName: row.supervisorName,
    supervisorContact: row.supervisorContact,
    isSystem: row.isSystem,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function requireDistributorAdminContext(): Promise<
  | { ok: true; user: AuthUserProfile; organizationId: string }
  | { ok: false; error: string }
> {
  const ctx = await getAuthContext();

  if (!ctx.authenticated) {
    return {
      ok: false,
      error: "Authentication required. Please sign in again.",
    };
  }

  if (ctx.reason !== "OK" || !ctx.user) {
    return { ok: false, error: "Your account or organization is not active." };
  }

  if (ctx.user.role !== "DISTRIBUTOR_ADMIN") {
    return {
      ok: false,
      error: "Forbidden: Distributor Admin access is required.",
    };
  }

  if (
    !ctx.user.organizationId ||
    !ctx.user.organization ||
    ctx.user.organization.type !== "DISTRIBUTOR" ||
    ctx.user.organization.status !== "ACTIVE"
  ) {
    return {
      ok: false,
      error: "No active distributor organization is associated with this account.",
    };
  }

  return {
    ok: true,
    user: ctx.user,
    organizationId: ctx.user.organizationId,
  };
}

interface ValidatedWarehouseInput {
  name: string;
  code: string;
  city: string;
  address: string;
  capacityCases: number;
  supervisorName: string | null;
  supervisorContact: string | null;
  status: "ACTIVE" | "INACTIVE";
}

function validateDistributorWarehouseInput(
  payload: DistributorWarehouseMutationPayload
): { ok: true; data: ValidatedWarehouseInput } | { ok: false; error: string } {
  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  if (name.length < 2 || name.length > 120) {
    return {
      ok: false,
      error: "Godown Name must be between 2 and 120 characters.",
    };
  }

  const code =
    typeof payload.code === "string" ? payload.code.trim().toUpperCase() : "";
  if (!WAREHOUSE_CODE_REGEX.test(code)) {
    return {
      ok: false,
      error:
        "Godown Code must be 2–32 characters using letters, numbers, hyphens, or underscores.",
    };
  }

  const city = typeof payload.city === "string" ? payload.city.trim() : "";
  if (city.length < 2 || city.length > 80) {
    return { ok: false, error: "City must be between 2 and 80 characters." };
  }

  const address =
    typeof payload.address === "string" ? payload.address.trim() : "";
  if (address.length < 3 || address.length > 240) {
    return {
      ok: false,
      error: "Address must be between 3 and 240 characters.",
    };
  }

  const parsedCapacity =
    typeof payload.capacityCases === "number"
      ? payload.capacityCases
      : typeof payload.capacityCases === "string" &&
          String(payload.capacityCases).trim() !== ""
        ? Number(payload.capacityCases)
        : NaN;

  if (
    !Number.isInteger(parsedCapacity) ||
    parsedCapacity < 1 ||
    parsedCapacity > 10_000_000
  ) {
    return {
      ok: false,
      error:
        "Storage Capacity must be a whole number between 1 and 10,000,000 cases.",
    };
  }

  const supervisorNameRaw =
    typeof payload.supervisorName === "string"
      ? payload.supervisorName.trim()
      : "";
  if (supervisorNameRaw.length > 100) {
    return {
      ok: false,
      error: "Supervisor Name must be 100 characters or fewer.",
    };
  }

  const supervisorContactRaw =
    typeof payload.supervisorContact === "string"
      ? payload.supervisorContact.trim()
      : "";
  if (supervisorContactRaw && !isValidNepalPhone(supervisorContactRaw)) {
    return {
      ok: false,
      error: "Supervisor Contact must be a valid phone number (7–15 digits).",
    };
  }

  const rawStatus =
    typeof payload.status === "string"
      ? payload.status.trim().toUpperCase()
      : "ACTIVE";
  if (rawStatus !== "ACTIVE" && rawStatus !== "INACTIVE") {
    return { ok: false, error: "Status must be Active or Inactive." };
  }

  return {
    ok: true,
    data: {
      name,
      code,
      city,
      address,
      capacityCases: parsedCapacity,
      supervisorName: supervisorNameRaw || null,
      supervisorContact: supervisorContactRaw || null,
      status: rawStatus,
    },
  };
}

export async function listDistributorWarehouses(
  organizationId: string
): Promise<DistributorWarehouseItem[]> {
  const rows = await prisma.warehouse.findMany({
    where: {
      organizationId,
      type: "DISTRIBUTOR_GODOWN",
    },
    select: WAREHOUSE_SELECT,
    orderBy: [{ createdAt: "desc" }],
  });

  return rows.map(serializeWarehouse);
}

export async function createDistributorWarehouse(params: {
  actorUserId: string;
  organizationId: string;
  payload: DistributorWarehouseMutationPayload;
}): Promise<DistributorWarehouseActionResult> {
  const validated = validateDistributorWarehouseInput(params.payload);
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }

  const data = validated.data;

  const duplicate = await prisma.warehouse.findUnique({
    where: {
      organizationId_code: {
        organizationId: params.organizationId,
        code: data.code,
      },
    },
    select: { id: true },
  });

  if (duplicate) {
    return {
      ok: false,
      error: `A godown with code "${data.code}" already exists in your organization.`,
    };
  }

  const created = await prisma.warehouse.create({
    data: {
      organizationId: params.organizationId,
      code: data.code,
      name: data.name,
      type: "DISTRIBUTOR_GODOWN",
      city: data.city,
      address: data.address,
      capacityCases: data.capacityCases,
      supervisorName: data.supervisorName,
      supervisorContact: data.supervisorContact,
      isSystem: false,
      status: data.status,
    },
    select: WAREHOUSE_SELECT,
  });

  await recordPlatformAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: "DISTRIBUTOR_WAREHOUSE_CREATED",
    entityType: "Warehouse",
    entityId: created.id,
    metadata: {
      code: created.code,
      name: created.name,
      type: created.type,
      status: created.status,
    },
  });

  return { ok: true, data: serializeWarehouse(created) };
}

export async function updateDistributorWarehouse(params: {
  actorUserId: string;
  organizationId: string;
  warehouseId: string;
  payload: DistributorWarehouseMutationPayload;
}): Promise<DistributorWarehouseActionResult> {
  if (!UUID_REGEX.test(params.warehouseId)) {
    return { ok: false, error: "Invalid warehouse ID." };
  }

  const existing = await prisma.warehouse.findFirst({
    where: {
      id: params.warehouseId,
      organizationId: params.organizationId,
      type: "DISTRIBUTOR_GODOWN",
    },
    select: WAREHOUSE_SELECT,
  });

  if (!existing) {
    return { ok: false, error: "Warehouse not found." };
  }

  if (existing.isSystem) {
    return {
      ok: false,
      error: "System-managed warehouses cannot be manually edited.",
    };
  }

  const validated = validateDistributorWarehouseInput(params.payload);
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }

  const data = validated.data;

  if (data.code !== existing.code) {
    const duplicate = await prisma.warehouse.findUnique({
      where: {
        organizationId_code: {
          organizationId: params.organizationId,
          code: data.code,
        },
      },
      select: { id: true },
    });

    if (duplicate) {
      return {
        ok: false,
        error: `A godown with code "${data.code}" already exists in your organization.`,
      };
    }
  }

  const updated = await prisma.warehouse.update({
    where: { id: existing.id },
    data: {
      code: data.code,
      name: data.name,
      city: data.city,
      address: data.address,
      capacityCases: data.capacityCases,
      supervisorName: data.supervisorName,
      supervisorContact: data.supervisorContact,
      status: data.status,
    },
    select: WAREHOUSE_SELECT,
  });

  await recordPlatformAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: "DISTRIBUTOR_WAREHOUSE_UPDATED",
    entityType: "Warehouse",
    entityId: updated.id,
    metadata: {
      previous: {
        code: existing.code,
        name: existing.name,
        status: existing.status,
      },
      current: {
        code: updated.code,
        name: updated.name,
        status: updated.status,
      },
    },
  });

  return { ok: true, data: serializeWarehouse(updated) };
}

export async function setDistributorWarehouseStatus(params: {
  actorUserId: string;
  organizationId: string;
  warehouseId: string;
  nextStatus: "ACTIVE" | "INACTIVE";
}): Promise<DistributorWarehouseActionResult> {
  if (!UUID_REGEX.test(params.warehouseId)) {
    return { ok: false, error: "Invalid warehouse ID." };
  }

  if (params.nextStatus !== "ACTIVE" && params.nextStatus !== "INACTIVE") {
    return { ok: false, error: "Invalid warehouse status." };
  }

  const existing = await prisma.warehouse.findFirst({
    where: {
      id: params.warehouseId,
      organizationId: params.organizationId,
      type: "DISTRIBUTOR_GODOWN",
    },
    select: WAREHOUSE_SELECT,
  });

  if (!existing) {
    return { ok: false, error: "Warehouse not found." };
  }

  if (existing.isSystem) {
    return {
      ok: false,
      error: "System-managed warehouses cannot be manually deactivated or reactivated.",
    };
  }

  const updated = await prisma.warehouse.update({
    where: { id: existing.id },
    data: { status: params.nextStatus },
    select: WAREHOUSE_SELECT,
  });

  await recordPlatformAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action:
      params.nextStatus === "ACTIVE"
        ? "DISTRIBUTOR_WAREHOUSE_REACTIVATED"
        : "DISTRIBUTOR_WAREHOUSE_DEACTIVATED",
    entityType: "Warehouse",
    entityId: updated.id,
    metadata: {
      code: updated.code,
      name: updated.name,
      previousStatus: existing.status,
      nextStatus: updated.status,
    },
  });

  return { ok: true, data: serializeWarehouse(updated) };
}
