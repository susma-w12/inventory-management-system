import type { RecordStatus, WarehouseType } from "@/generated/prisma/enums";
import { getAuthContext, type AuthUserProfile } from "@/lib/auth/session";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { prisma } from "@/lib/prisma";
import { isValidNepalPhone } from "@/lib/validations/auth";

export type CompanyManagedWarehouseType = "CENTRAL_WAREHOUSE" | "DEPOT";
export type CompanyWarehouseViewType =
  | CompanyManagedWarehouseType
  | "IN_TRANSIT"
  | "DISTRIBUTOR_GODOWN";
export type CompanyWarehouseOwnership = "COMPANY" | "DISTRIBUTOR";

export interface CompanyWarehouseItem {
  id: string;
  organizationId: string;
  ownership: CompanyWarehouseOwnership;
  ownerOrganizationName: string | null;
  isReadOnly: boolean;
  code: string;
  name: string;
  type: CompanyWarehouseViewType;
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

export interface WarehouseMutationPayload {
  name: string;
  code: string;
  type: string;
  city: string;
  address: string;
  capacityCases: number | string | null;
  supervisorName?: string | null;
  supervisorContact?: string | null;
  status?: string;
}

export interface WarehouseActionResult<T = CompanyWarehouseItem> {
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

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const WAREHOUSE_CODE_REGEX = /^[A-Z0-9_-]{2,32}$/;

function serializeWarehouse(row: {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  type: WarehouseType;
  address: string;
  city: string | null;
  capacityCases: number | null;
  supervisorName: string | null;
  supervisorContact: string | null;
  isSystem: boolean;
  status: RecordStatus;
  createdAt: Date;
  updatedAt: Date;
}, options?: {
  ownership?: CompanyWarehouseOwnership;
  ownerOrganizationName?: string | null;
}): CompanyWarehouseItem {
  const viewType: CompanyWarehouseViewType =
    row.type === "CENTRAL_WAREHOUSE" ||
    row.type === "DEPOT" ||
    row.type === "IN_TRANSIT" ||
    row.type === "DISTRIBUTOR_GODOWN"
      ? row.type
      : "DEPOT";

  const ownership: CompanyWarehouseOwnership =
    options?.ownership ??
    (viewType === "DISTRIBUTOR_GODOWN" ? "DISTRIBUTOR" : "COMPANY");

  const isReadOnly =
    ownership === "DISTRIBUTOR" ||
    row.isSystem ||
    viewType === "IN_TRANSIT" ||
    viewType === "DISTRIBUTOR_GODOWN";

  return {
    id: row.id,
    organizationId: row.organizationId,
    ownership,
    ownerOrganizationName: options?.ownerOrganizationName ?? null,
    isReadOnly,
    code: row.code,
    name: row.name,
    type: viewType,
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

export async function requireCompanyAdminContext(): Promise<
  | { ok: true; user: AuthUserProfile; organizationId: string }
  | { ok: false; error: string }
> {
  const ctx = await getAuthContext();

  if (!ctx.authenticated) {
    return { ok: false, error: "Authentication required. Please sign in again." };
  }

  if (ctx.reason !== "OK" || !ctx.user) {
    return { ok: false, error: "Your account or organization is not active." };
  }

  if (ctx.user.role !== "COMPANY_ADMIN") {
    return { ok: false, error: "Forbidden: Company Admin access is required." };
  }

  if (
    !ctx.user.organizationId ||
    !ctx.user.organization ||
    ctx.user.organization.type !== "COMPANY" ||
    ctx.user.organization.status !== "ACTIVE"
  ) {
    return {
      ok: false,
      error: "No active company organization is associated with this account.",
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
  type: CompanyManagedWarehouseType;
  city: string;
  address: string;
  capacityCases: number;
  supervisorName: string | null;
  supervisorContact: string | null;
  status: "ACTIVE" | "INACTIVE";
}

function validateWarehouseInput(
  payload: WarehouseMutationPayload
): { ok: true; data: ValidatedWarehouseInput } | { ok: false; error: string } {
  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  if (name.length < 2 || name.length > 120) {
    return {
      ok: false,
      error: "Warehouse Name must be between 2 and 120 characters.",
    };
  }

  const code =
    typeof payload.code === "string" ? payload.code.trim().toUpperCase() : "";
  if (!WAREHOUSE_CODE_REGEX.test(code)) {
    return {
      ok: false,
      error:
        "Warehouse Code must be 2–32 characters using letters, numbers, hyphens, or underscores.",
    };
  }

  const rawType = typeof payload.type === "string" ? payload.type.trim() : "";
  if (rawType !== "CENTRAL_WAREHOUSE" && rawType !== "DEPOT") {
    return {
      ok: false,
      error:
        "Warehouse Type must be either Central Warehouse or Depot.",
    };
  }

  const city = typeof payload.city === "string" ? payload.city.trim() : "";
  if (city.length < 2 || city.length > 80) {
    return { ok: false, error: "City must be between 2 and 80 characters." };
  }

  const address = typeof payload.address === "string" ? payload.address.trim() : "";
  if (address.length < 3 || address.length > 240) {
    return { ok: false, error: "Address must be between 3 and 240 characters." };
  }

  const parsedCapacity =
    typeof payload.capacityCases === "number"
      ? payload.capacityCases
      : typeof payload.capacityCases === "string" && payload.capacityCases.trim() !== ""
      ? Number(payload.capacityCases)
      : NaN;

  if (
    !Number.isInteger(parsedCapacity) ||
    parsedCapacity < 1 ||
    parsedCapacity > 10_000_000
  ) {
    return {
      ok: false,
      error: "Storage Capacity must be a whole number between 1 and 10,000,000 cases.",
    };
  }

  const supervisorNameRaw =
    typeof payload.supervisorName === "string" ? payload.supervisorName.trim() : "";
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
    typeof payload.status === "string" ? payload.status.trim().toUpperCase() : "ACTIVE";
  if (rawStatus !== "ACTIVE" && rawStatus !== "INACTIVE") {
    return { ok: false, error: "Status must be Active or Inactive." };
  }

  return {
    ok: true,
    data: {
      name,
      code,
      type: rawType,
      city,
      address,
      capacityCases: parsedCapacity,
      supervisorName: supervisorNameRaw || null,
      supervisorContact: supervisorContactRaw || null,
      status: rawStatus,
    },
  };
}

export async function listCompanyWarehouses(
  organizationId: string
): Promise<CompanyWarehouseItem[]> {
  const [companyRows, activeConnections] = await Promise.all([
    prisma.warehouse.findMany({
      where: {
        organizationId,
        isSystem: false,
        type: {
          in: ["CENTRAL_WAREHOUSE", "DEPOT"],
        },
      },
      select: WAREHOUSE_SELECT,
      orderBy: [{ isSystem: "asc" }, { createdAt: "desc" }],
    }),
    prisma.companyDistributorConnection.findMany({
      where: {
        companyId: organizationId,
        status: "ACTIVE",
        distributor: {
          type: "DISTRIBUTOR",
          status: "ACTIVE",
        },
      },
      select: {
        distributorId: true,
        distributor: {
          select: {
            name: true,
          },
        },
      },
    }),
  ]);

  const companyWarehouses = companyRows.map((row) =>
    serializeWarehouse(row, {
      ownership: "COMPANY",
      ownerOrganizationName: null,
    })
  );

  if (activeConnections.length === 0) {
    return companyWarehouses;
  }

  const distributorNameById = new Map<string, string>(
    activeConnections.map((conn) => [conn.distributorId, conn.distributor.name])
  );
  const connectedDistributorIds = Array.from(distributorNameById.keys());

  const distributorRows = await prisma.warehouse.findMany({
    where: {
      organizationId: { in: connectedDistributorIds },
      type: "DISTRIBUTOR_GODOWN",
    },
    select: WAREHOUSE_SELECT,
    orderBy: [{ createdAt: "desc" }],
  });

  const distributorWarehouses = distributorRows.map((row) =>
    serializeWarehouse(row, {
      ownership: "DISTRIBUTOR",
      ownerOrganizationName: distributorNameById.get(row.organizationId) ?? null,
    })
  );

  return [...companyWarehouses, ...distributorWarehouses];
}

export async function createCompanyWarehouse(params: {
  actorUserId: string;
  organizationId: string;
  payload: WarehouseMutationPayload;
}): Promise<WarehouseActionResult> {
  const validated = validateWarehouseInput(params.payload);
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
      error: `A warehouse with code "${data.code}" already exists in your company.`,
    };
  }

  const created = await prisma.warehouse.create({
    data: {
      organizationId: params.organizationId,
      code: data.code,
      name: data.name,
      type: data.type,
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
    action: "WAREHOUSE_CREATED",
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

export async function updateCompanyWarehouse(params: {
  actorUserId: string;
  organizationId: string;
  warehouseId: string;
  payload: WarehouseMutationPayload;
}): Promise<WarehouseActionResult> {
  if (!UUID_REGEX.test(params.warehouseId)) {
    return { ok: false, error: "Invalid warehouse ID." };
  }

  const existing = await prisma.warehouse.findFirst({
    where: {
      id: params.warehouseId,
      organizationId: params.organizationId,
    },
    select: WAREHOUSE_SELECT,
  });

  if (!existing) {
    return { ok: false, error: "Warehouse not found." };
  }

  if (existing.isSystem || existing.type === "IN_TRANSIT") {
    return {
      ok: false,
      error: "System-managed IN_TRANSIT warehouses cannot be manually edited.",
    };
  }

  if (existing.type !== "CENTRAL_WAREHOUSE" && existing.type !== "DEPOT") {
    return {
      ok: false,
      error:
        "Only company-owned Central Warehouses and Depots can be edited by a Company Admin.",
    };
  }

  const validated = validateWarehouseInput(params.payload);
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
        error: `A warehouse with code "${data.code}" already exists in your company.`,
      };
    }
  }

  const updated = await prisma.warehouse.update({
    where: { id: existing.id },
    data: {
      code: data.code,
      name: data.name,
      type: data.type,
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
    action: "WAREHOUSE_UPDATED",
    entityType: "Warehouse",
    entityId: updated.id,
    metadata: {
      previous: {
        code: existing.code,
        name: existing.name,
        type: existing.type,
        status: existing.status,
      },
      current: {
        code: updated.code,
        name: updated.name,
        type: updated.type,
        status: updated.status,
      },
    },
  });

  return { ok: true, data: serializeWarehouse(updated) };
}

export async function setCompanyWarehouseStatus(params: {
  actorUserId: string;
  organizationId: string;
  warehouseId: string;
  nextStatus: "ACTIVE" | "INACTIVE";
}): Promise<WarehouseActionResult> {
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
    },
    select: WAREHOUSE_SELECT,
  });

  if (!existing) {
    return { ok: false, error: "Warehouse not found." };
  }

  if (existing.isSystem || existing.type === "IN_TRANSIT") {
    return {
      ok: false,
      error:
        "System-managed IN_TRANSIT warehouses cannot be manually deactivated or reactivated.",
    };
  }

  if (existing.type !== "CENTRAL_WAREHOUSE" && existing.type !== "DEPOT") {
    return {
      ok: false,
      error:
        "Only company-owned Central Warehouses and Depots can be updated by a Company Admin.",
    };
  }

  if (params.nextStatus === "INACTIVE") {
    const [activeBalance, pendingTransfer, activeDispatch] = await Promise.all([
      prisma.inventoryBalance.findFirst({
        where: {
          organizationId: params.organizationId,
          warehouseId: existing.id,
          OR: [{ quantityBase: { gt: 0 } }, { reservedBase: { gt: 0 } }],
        },
        select: { id: true },
      }),
      prisma.stockTransfer.findFirst({
        where: {
          organizationId: params.organizationId,
          status: { in: ["PENDING", "IN_TRANSIT"] },
          OR: [{ fromWarehouseId: existing.id }, { toWarehouseId: existing.id }],
        },
        select: { id: true, transferNumber: true },
      }),
      prisma.dispatch.findFirst({
        where: {
          senderOrganizationId: params.organizationId,
          fromWarehouseId: existing.id,
          status: { in: ["IN_TRANSIT", "PARTIALLY_RECEIVED"] },
        },
        select: { id: true, challanNumber: true },
      }),
    ]);

    if (activeBalance) {
      return {
        ok: false,
        error:
          "Cannot deactivate a warehouse that still holds on-hand or reserved stock. Transfer or adjust stock to 0 first.",
      };
    }

    if (pendingTransfer) {
      return {
        ok: false,
        error: `Cannot deactivate this warehouse while internal transfer ${pendingTransfer.transferNumber} is pending or in transit.`,
      };
    }

    if (activeDispatch) {
      return {
        ok: false,
        error: `Cannot deactivate this warehouse while dispatch ${activeDispatch.challanNumber} is still in transit.`,
      };
    }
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
        ? "WAREHOUSE_REACTIVATED"
        : "WAREHOUSE_DEACTIVATED",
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
