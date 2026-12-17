import { prisma } from "@/lib/prisma";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { notifyUserIds } from "@/lib/notifications";
import type { Prisma, RecordStatus } from "@/generated/prisma/client";
import type { Retailer } from "@/types";

export interface DistributorRetailerInvoiceLineSummary {
  Variant_Name: string;
  SKU_Code: string;
  Cases: number;
}

export interface DistributorRetailerInvoiceSummary {
  Invoice_ID: string;
  Invoice_No: string;
  Invoice_Date: string;
  Total_Cases: number;
  SKU_Count: number;
  Total_Amount_NPR: number;
  Status: string;
  Lines: DistributorRetailerInvoiceLineSummary[];
}

export interface DistributorRetailerItem extends Retailer {
  Beat_ID: string | null;
  Total_Invoices: number;
  Assigned_Salesman_ID: string | null;
  Assigned_Salesman_Name: string | null;
  recentInvoices: DistributorRetailerInvoiceSummary[];
}

export interface DistributorRetailerBeatOption {
  id: string;
  code: string;
  name: string;
  area: string | null;
}

export interface DistributorRetailerSalesmanOption {
  id: string;
  fullName: string;
  beatIds: string[];
  beatNames: string[];
}

export interface DistributorRetailersData {
  retailers: DistributorRetailerItem[];
  beats: DistributorRetailerBeatOption[];
  salesmen: DistributorRetailerSalesmanOption[];
  nextAutoCodeIndex: number;
  nextAutoCode: string;
}

export interface CreateDistributorRetailerInput {
  name: string;
  proprietorName: string;
  phone: string;
  beatName: string;
  address: string;
  landmark?: string;
  panVat?: string;
  status?: "active" | "inactive";
  /** Salesman who covers this route. Leave empty to keep the outlet unassigned. */
  salesmanId?: string | null;
}

export interface UpdateDistributorRetailerInput {
  name: string;
  proprietorName: string;
  phone: string;
  beatName: string;
  address: string;
  landmark?: string;
  panVat?: string;
  status?: "active" | "inactive";
  /**
   * Salesman who covers this route. Omit to keep the current salesman,
   * send null or an empty string to remove the assignment.
   */
  salesmanId?: string | null;
}

export interface ImportDistributorRetailerRowInput {
  name: string;
  proprietor: string;
  phone: string;
  beat: string;
  address: string;
  landmark?: string;
  panVat?: string;
}

export type RetailerServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function normalizeText(value?: string | null): string {
  return (value ?? "").trim();
}

function normalizePhoneForComparison(phone: string): string {
  return phone.replace(/[^0-9+]/g, "").trim();
}

function deriveAreaFromBeatName(beatName: string): string {
  const firstSegment = beatName.split("-")[0]?.trim();
  return firstSegment || beatName.trim();
}

function parseRetNumericSuffix(code: string): number {
  const match = /^RET-(\d+)$/i.exec(code.trim());
  if (!match) return 0;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function formatRetCode(num: number): string {
  return `RET-${String(num).padStart(3, "0")}`;
}

function parseBeatNumericSuffix(code: string): number {
  const match = /^BEAT-(\d+)$/i.exec(code.trim());
  if (!match) return 0;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function formatBeatCode(num: number): string {
  return `BEAT-${String(num).padStart(3, "0")}`;
}

function toRecordStatus(status?: "active" | "inactive"): RecordStatus {
  return status === "inactive" ? "INACTIVE" : "ACTIVE";
}

function validateRetailerFields(input: {
  name: string;
  proprietorName: string;
  phone: string;
  beatName: string;
  address: string;
}): string | null {
  const name = normalizeText(input.name);
  const proprietorName = normalizeText(input.proprietorName);
  const phone = normalizeText(input.phone);
  const beatName = normalizeText(input.beatName);
  const address = normalizeText(input.address);

  if (!name) return "Store name is required.";
  if (!proprietorName) return "Proprietor name is required.";
  if (!phone || phone === "+977-") return "Contact phone number is required.";
  if (phone.replace(/\D/g, "").length < 7) {
    return "Please enter a valid contact phone number.";
  }
  if (!beatName) return "Route / Beat is required.";
  if (!address) return "Physical address is required.";
  return null;
}

async function getNextRetailerCodeNumber(
  tx: Prisma.TransactionClient,
  organizationId: string
): Promise<number> {
  const existing = await tx.retailer.findMany({
    where: { organizationId },
    select: { code: true },
  });

  let maxNum = 0;
  for (const row of existing) {
    const num = parseRetNumericSuffix(row.code);
    if (num > maxNum) maxNum = num;
  }
  return maxNum + 1;
}

async function generateNextBeatCode(
  tx: Prisma.TransactionClient,
  organizationId: string
): Promise<string> {
  const existing = await tx.beat.findMany({
    where: { organizationId },
    select: { code: true },
  });

  let maxNum = 0;
  for (const row of existing) {
    const num = parseBeatNumericSuffix(row.code);
    if (num > maxNum) maxNum = num;
  }
  return formatBeatCode(maxNum + 1);
}

/**
 * Resolves a Route / Beat by name or code within the distributor organization.
 * Rejects inactive beats without reactivating them; creates a new ACTIVE beat if none exists.
 */
async function resolveBeatForDistributorRetailer(
  tx: Prisma.TransactionClient,
  organizationId: string,
  rawBeatName: string
): Promise<
  RetailerServiceResult<{
    id: string;
    code: string;
    name: string;
    area: string | null;
  }>
> {
  const trimmed = normalizeText(rawBeatName);
  if (!trimmed) {
    return { ok: false, error: "Route / Beat is required." };
  }

  const existing = await tx.beat.findFirst({
    where: {
      organizationId,
      OR: [
        { name: { equals: trimmed, mode: "insensitive" } },
        { code: { equals: trimmed, mode: "insensitive" } },
      ],
    },
    select: {
      id: true,
      code: true,
      name: true,
      area: true,
      status: true,
    },
  });

  if (existing) {
    if (existing.status !== "ACTIVE") {
      return {
        ok: false,
        error: `Beat "${existing.name}" is currently inactive. Please select an active beat or reactivate it before assigning retailers.`,
      };
    }
    return {
      ok: true,
      data: {
        id: existing.id,
        code: existing.code,
        name: existing.name,
        area: existing.area,
      },
    };
  }

  const code = await generateNextBeatCode(tx, organizationId);
  const created = await tx.beat.create({
    data: {
      organizationId,
      code,
      name: trimmed,
      area: deriveAreaFromBeatName(trimmed),
      status: "ACTIVE",
    },
    select: {
      id: true,
      code: true,
      name: true,
      area: true,
    },
  });

  return { ok: true, data: created };
}

/**
 * Checks that a salesman exists, is active, and covers the given route.
 * Retailer assignment is manual, so two salesmen on one route stay separate.
 */
async function resolveSalesmanForRetailerRoute(
  tx: Prisma.TransactionClient,
  organizationId: string,
  beatId: string,
  salesmanId: string
): Promise<RetailerServiceResult<string>> {
  const salesman = await tx.user.findFirst({
    where: {
      id: salesmanId,
      organizationId,
      role: "SALESMAN",
      status: "ACTIVE",
    },
    select: {
      id: true,
      beatAssignments: {
        where: { beatId },
        select: { id: true },
      },
      salesmanProfile: {
        select: { assignedBeatId: true },
      },
    },
  });

  if (!salesman) {
    return {
      ok: false,
      error: "Selected salesman was not found or is not active.",
    };
  }

  const coversRoute =
    salesman.beatAssignments.length > 0 ||
    salesman.salesmanProfile?.assignedBeatId === beatId;

  if (!coversRoute) {
    return {
      ok: false,
      error:
        "The selected salesman does not work on this route. Please pick a salesman for this route.",
    };
  }

  return { ok: true, data: salesman.id };
}

/**
 * Fetches all retailers, active beats, invoice summaries, and salesman assignments
 * for a distributor organization.
 */
export async function listDistributorRetailersData(
  organizationId: string
): Promise<DistributorRetailersData> {
  const [retailers, beats, salesmanRows] = await Promise.all([
    prisma.retailer.findMany({
      where: { organizationId },
      orderBy: [{ createdAt: "desc" }, { code: "asc" }],
      include: {
        beat: {
          select: {
            id: true,
            code: true,
            name: true,
            area: true,
          },
        },
        assignedSalesman: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        _count: {
          select: {
            orders: true,
            invoices: true,
          },
        },
        invoices: {
          orderBy: [{ invoiceDate: "desc" }, { createdAt: "desc" }],
          take: 5,
          include: {
            lines: {
              include: {
                variant: {
                  select: {
                    skuCode: true,
                    variantName: true,
                  },
                },
              },
            },
          },
        },
      },
    }),
    prisma.beat.findMany({
      where: {
        organizationId,
        status: "ACTIVE",
      },
      orderBy: [{ name: "asc" }],
      select: {
        id: true,
        code: true,
        name: true,
        area: true,
      },
    }),
    prisma.user.findMany({
      where: {
        organizationId,
        role: "SALESMAN",
        status: "ACTIVE",
      },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        salesmanProfile: {
          select: {
            assignedBeat: {
              select: { id: true, name: true },
            },
          },
        },
        beatAssignments: {
          where: { beat: { status: "ACTIVE" } },
          select: {
            beat: { select: { id: true, name: true } },
          },
        },
      },
    }),
  ]);

  const salesmen: DistributorRetailerSalesmanOption[] = salesmanRows.map((s) => {
    const beatMap = new Map<string, string>();
    if (s.salesmanProfile?.assignedBeat) {
      beatMap.set(
        s.salesmanProfile.assignedBeat.id,
        s.salesmanProfile.assignedBeat.name
      );
    }
    for (const assignment of s.beatAssignments) {
      beatMap.set(assignment.beat.id, assignment.beat.name);
    }
    const fullName = [s.firstName, s.lastName]
      .filter((part) => part && part !== "-")
      .join(" ")
      .trim();
    return {
      id: s.id,
      fullName: fullName || s.email,
      beatIds: Array.from(beatMap.keys()),
      beatNames: Array.from(beatMap.values()),
    };
  });

  let maxCodeNum = 0;
  for (const row of retailers) {
    const num = parseRetNumericSuffix(row.code);
    if (num > maxCodeNum) maxCodeNum = num;
  }
  const nextAutoCodeIndex = maxCodeNum + 1;
  const nextAutoCode = formatRetCode(nextAutoCodeIndex);

  const mappedRetailers: DistributorRetailerItem[] = retailers.map((row) => {
    const recentInvoices: DistributorRetailerInvoiceSummary[] = row.invoices.map(
      (inv) => {
        const lines: DistributorRetailerInvoiceLineSummary[] = inv.lines.map(
          (line) => ({
            Variant_Name: line.variant.variantName,
            SKU_Code: line.variant.skuCode,
            Cases: Number(line.cases),
          })
        );
        const totalCases = lines.reduce((sum, l) => sum + l.Cases, 0);

        return {
          Invoice_ID: inv.id,
          Invoice_No: inv.invoiceNumber,
          Invoice_Date: inv.invoiceDate.toISOString().slice(0, 10),
          Total_Cases: Math.round(totalCases * 100) / 100,
          SKU_Count: lines.length,
          Total_Amount_NPR: Number(inv.totalAmountNpr),
          Status: inv.status,
          Lines: lines,
        };
      }
    );

    const totalOrdersCount = Math.max(row._count.orders, row._count.invoices);
    const assignedSalesmanName = row.assignedSalesman
      ? `${row.assignedSalesman.firstName} ${row.assignedSalesman.lastName}`.trim() ||
        null
      : null;

    return {
      Retailer_ID: row.id,
      Business_ID: "",
      Distributor_ID: row.organizationId,
      Code: row.code,
      Name: row.name,
      Proprietor: row.proprietorName ?? undefined,
      Phone: row.phone,
      Area: row.area,
      Beat: row.beat?.name ?? row.area,
      Beat_ID: row.beatId ?? null,
      Address: row.address,
      Landmark: row.landmark ?? undefined,
      PAN_VAT: row.panVat ?? "N/A",
      Total_Orders: totalOrdersCount,
      Total_Invoices: row._count.invoices,
      Assigned_Salesman_ID: row.assignedSalesmanId ?? null,
      Assigned_Salesman_Name: assignedSalesmanName,
      Created_At: row.createdAt.toISOString(),
      Status: row.status === "INACTIVE" ? "inactive" : "active",
      recentInvoices,
    };
  });

  return {
    retailers: mappedRetailers,
    beats,
    salesmen,
    nextAutoCodeIndex,
    nextAutoCode,
  };
}

/**
 * Creates a new retailer outlet scoped to the distributor organization.
 */
export async function createDistributorRetailer(params: {
  actorUserId: string;
  organizationId: string;
  input: CreateDistributorRetailerInput;
}): Promise<RetailerServiceResult<{ id: string; code: string; name: string }>> {
  const { actorUserId, organizationId, input } = params;
  const validationError = validateRetailerFields(input);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const name = normalizeText(input.name);
  const proprietorName = normalizeText(input.proprietorName);
  const phone = normalizeText(input.phone);
  const beatName = normalizeText(input.beatName);
  const address = normalizeText(input.address);
  const landmark = normalizeText(input.landmark) || null;
  const rawPanVat = normalizeText(input.panVat);
  const panVat = rawPanVat && rawPanVat !== "N/A" ? rawPanVat : null;
  const status = toRecordStatus(input.status);

  try {
    let resolvedSalesmanId: string | null = null;
    const created = await prisma.$transaction(async (tx) => {
      const beatRes = await resolveBeatForDistributorRetailer(
        tx,
        organizationId,
        beatName
      );
      if (!beatRes.ok) {
        throw new Error(beatRes.error);
      }

      // A route can have more than one salesman, so the assignment is a choice,
      // not a guess. Leave it empty when no salesman is picked.
      const requestedSalesmanId = normalizeText(input.salesmanId);
      if (requestedSalesmanId) {
        const salesmanRes = await resolveSalesmanForRetailerRoute(
          tx,
          organizationId,
          beatRes.data.id,
          requestedSalesmanId
        );
        if (!salesmanRes.ok) {
          throw new Error(salesmanRes.error);
        }
        resolvedSalesmanId = salesmanRes.data;
      }

      const nextNum = await getNextRetailerCodeNumber(tx, organizationId);
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const candidateCode = formatRetCode(nextNum + attempt);
        const existingCode = await tx.retailer.findUnique({
          where: {
            organizationId_code: {
              organizationId,
              code: candidateCode,
            },
          },
          select: { id: true },
        });
        if (existingCode) continue;

        return tx.retailer.create({
          data: {
            organizationId,
            beatId: beatRes.data.id,
            code: candidateCode,
            name,
            proprietorName,
            phone,
            area: beatRes.data.area ?? deriveAreaFromBeatName(beatRes.data.name),
            address,
            landmark,
            panVat,
            status,
            ...(resolvedSalesmanId
              ? {
                  assignedSalesmanId: resolvedSalesmanId,
                  assignedAt: new Date(),
                }
              : {}),
          },
          select: {
            id: true,
            code: true,
            name: true,
          },
        });
      }

      throw new Error("Unable to allocate a unique retailer code. Please retry.");
    });

    await recordPlatformAuditLog({
      actorUserId,
      organizationId,
      action: "DISTRIBUTOR_RETAILER_CREATED",
      entityType: "RETAILER",
      entityId: created.id,
      metadata: {
        code: created.code,
        name: created.name,
        beatName,
        status,
      },
    });

    if (resolvedSalesmanId) {
      await notifyUserIds([resolvedSalesmanId], {
        organizationId,
        type: "SYSTEM",
        title: "New retailer assigned",
        message: `${created.name} (${created.code}) on ${beatName} is now in your route.`,
        entityType: "RETAILER",
        entityId: created.id,
      });
    }

    return { ok: true, data: created };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to create retailer outlet.",
    };
  }
}

/**
 * Updates an existing retailer outlet's details, beat, and status.
 * Preserves assignedSalesmanId and assignedAt untouched.
 */
export async function updateDistributorRetailer(params: {
  actorUserId: string;
  organizationId: string;
  retailerId: string;
  input: UpdateDistributorRetailerInput;
}): Promise<RetailerServiceResult<{ id: string; code: string; name: string }>> {
  const { actorUserId, organizationId, retailerId, input } = params;
  const validationError = validateRetailerFields(input);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const name = normalizeText(input.name);
  const proprietorName = normalizeText(input.proprietorName);
  const phone = normalizeText(input.phone);
  const beatName = normalizeText(input.beatName);
  const address = normalizeText(input.address);
  const landmark = normalizeText(input.landmark) || null;
  const rawPanVat = normalizeText(input.panVat);
  const panVat = rawPanVat && rawPanVat !== "N/A" ? rawPanVat : null;
  const status = toRecordStatus(input.status);
  const requestedSalesmanId = normalizeText(input.salesmanId);

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.retailer.findFirst({
        where: {
          id: retailerId,
          organizationId,
        },
        select: {
          id: true,
          code: true,
          assignedSalesmanId: true,
        },
      });

      if (!existing) {
        throw new Error("Retailer outlet not found in this distributor organization.");
      }

      const beatRes = await resolveBeatForDistributorRetailer(
        tx,
        organizationId,
        beatName
      );
      if (!beatRes.ok) {
        throw new Error(beatRes.error);
      }

      // The salesman is picked by the admin. An undefined value keeps the
      // current salesman, an empty value removes it, and an id sets it after a
      // route check.
      let salesmanUpdate: {
        assignedSalesmanId: string | null;
        assignedAt: Date | null;
      } | null = null;

      if (input.salesmanId !== undefined) {
        const requestedSalesmanId = normalizeText(input.salesmanId);
        if (requestedSalesmanId) {
          const salesmanRes = await resolveSalesmanForRetailerRoute(
            tx,
            organizationId,
            beatRes.data.id,
            requestedSalesmanId
          );
          if (!salesmanRes.ok) {
            throw new Error(salesmanRes.error);
          }
          salesmanUpdate = {
            assignedSalesmanId: salesmanRes.data,
            assignedAt: new Date(),
          };
        } else {
          salesmanUpdate = { assignedSalesmanId: null, assignedAt: null };
        }
      }

      return tx.retailer.update({
        where: { id: existing.id },
        data: {
          ...(salesmanUpdate ?? {}),
          beatId: beatRes.data.id,
          name,
          proprietorName,
          phone,
          area: beatRes.data.area ?? deriveAreaFromBeatName(beatRes.data.name),
          address,
          landmark,
          panVat,
          status,
        },
        select: {
          id: true,
          code: true,
          name: true,
        },
      });
    });

    await recordPlatformAuditLog({
      actorUserId,
      organizationId,
      action: "DISTRIBUTOR_RETAILER_UPDATED",
      entityType: "RETAILER",
      entityId: updated.id,
      metadata: {
        code: updated.code,
        name: updated.name,
        beatName,
        status,
      },
    });

    if (requestedSalesmanId) {
      await notifyUserIds([requestedSalesmanId], {
        organizationId,
        type: "SYSTEM",
        title: "Retailer assigned to you",
        message: `${updated.name} (${updated.code}) on ${beatName} is now in your route.`,
        entityType: "RETAILER",
        entityId: updated.id,
      });
    }

    return { ok: true, data: updated };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to update retailer outlet.",
    };
  }
}

/**
 * Bulk-imports validated retailer rows in a single transaction.
 */
export async function importDistributorRetailers(params: {
  actorUserId: string;
  organizationId: string;
  rows: ImportDistributorRetailerRowInput[];
}): Promise<RetailerServiceResult<{ importedCount: number }>> {
  const { actorUserId, organizationId, rows } = params;

  if (!Array.isArray(rows) || rows.length === 0) {
    return { ok: false, error: "No retailer rows provided to import." };
  }

  try {
    const imported = await prisma.$transaction(async (tx) => {
      const existingRetailers = await tx.retailer.findMany({
        where: { organizationId },
        select: {
          code: true,
          name: true,
          phone: true,
        },
      });

      const usedCodes = new Set(
        existingRetailers.map((r) => r.code.toUpperCase())
      );
      const existingNamePhoneKeys = new Set(
        existingRetailers.map(
          (r) =>
            `${r.name.trim().toLowerCase()}::${normalizePhoneForComparison(r.phone)}`
        )
      );

      let nextNum = 1;
      for (const r of existingRetailers) {
        const n = parseRetNumericSuffix(r.code);
        if (n >= nextNum) nextNum = n + 1;
      }

      const resolvedBeatCache = new Map<
        string,
        { id: string; name: string; area: string | null }
      >();

      const createdIds: string[] = [];

      for (let i = 0; i < rows.length; i += 1) {
        const row = rows[i];
        const rowNum = i + 1;
        const name = normalizeText(row.name);
        const proprietorName = normalizeText(row.proprietor) || "Owner";
        const phone = normalizeText(row.phone);
        const beatName = normalizeText(row.beat) || "Naxal-Baluwatar";
        const address = normalizeText(row.address) || "Kathmandu";
        const landmark = normalizeText(row.landmark) || null;
        const rawPanVat = normalizeText(row.panVat);
        const panVat = rawPanVat && rawPanVat !== "N/A" ? rawPanVat : null;

        const validationError = validateRetailerFields({
          name,
          proprietorName,
          phone,
          beatName,
          address,
        });
        if (validationError) {
          throw new Error(`Row ${rowNum} ("${name || "Unnamed"}"): ${validationError}`);
        }

        const dupKey = `${name.toLowerCase()}::${normalizePhoneForComparison(phone)}`;
        if (existingNamePhoneKeys.has(dupKey)) {
          throw new Error(
            `Row ${rowNum} ("${name}"): A retailer with this name and phone number already exists.`
          );
        }
        existingNamePhoneKeys.add(dupKey);

        const beatKey = beatName.toLowerCase();
        let beat = resolvedBeatCache.get(beatKey);
        if (!beat) {
          const beatRes = await resolveBeatForDistributorRetailer(
            tx,
            organizationId,
            beatName
          );
          if (!beatRes.ok) {
            throw new Error(`Row ${rowNum} ("${name}"): ${beatRes.error}`);
          }
          beat = beatRes.data;
          resolvedBeatCache.set(beatKey, beat);
        }

        while (usedCodes.has(formatRetCode(nextNum).toUpperCase())) {
          nextNum += 1;
        }
        const code = formatRetCode(nextNum);
        usedCodes.add(code.toUpperCase());
        nextNum += 1;

        const created = await tx.retailer.create({
          data: {
            organizationId,
            beatId: beat.id,
            code,
            name,
            proprietorName,
            phone,
            area: beat.area ?? deriveAreaFromBeatName(beat.name),
            address,
            landmark,
            panVat,
            status: "ACTIVE",
          },
          select: { id: true },
        });
        createdIds.push(created.id);
      }

      return createdIds;
    });

    await recordPlatformAuditLog({
      actorUserId,
      organizationId,
      action: "DISTRIBUTOR_RETAILERS_IMPORTED",
      entityType: "RETAILER",
      entityId: imported[0] ?? organizationId,
      metadata: {
        importedCount: imported.length,
      },
    });

    return { ok: true, data: { importedCount: imported.length } };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to import retailer outlets.",
    };
  }
}
