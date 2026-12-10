import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { sendSalesmanInvitationEmail } from "@/lib/email/resend";
import { isValidEmail, isValidNepalPhone } from "@/lib/validations/auth";
import type {
  InvitationStatus,
  Prisma,
  SalesmanActivityStatus,
  UserStatus,
} from "@/generated/prisma/client";

const INVITATION_EXPIRY_DAYS = 7;
const INVITATION_EXPIRY_MS = INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000;

export type UiActivityStatus = "Active" | "Idle" | "Inactive";

export interface DistributorBeatOption {
  id: string;
  code: string;
  name: string;
  area: string | null;
}

export interface DistributorRetailerOption {
  id: string;
  code: string;
  name: string;
  proprietorName: string | null;
  phone: string;
  area: string;
  beatId: string | null;
  beatName: string | null;
  assignedSalesmanId: string | null;
  assignedSalesmanName: string | null;
}

export interface DistributorSalesmanItem {
  id: string;
  code: string;
  fullName: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  assignedBeat: string;
  assignedBeatId: string | null;
  assignedBeats: DistributorBeatOption[];
  assignedBeatIds: string[];
  assignedRetailerIds: string[];
  assignedRetailerCount: number;
  ordersToday: number;
  lastActive: string;
  activityStatus: UiActivityStatus;
  userStatus: UserStatus;
  ordersThisMonth: number;
  totalCasesBooked: number;
  joinedDate: string;
}

export interface SalesmanInvitationItem {
  id: string;
  email: string;
  fullName: string;
  firstName: string;
  lastName: string;
  phone: string;
  salesmanCode: string;
  assignedBeat: string;
  dateJoined: string;
  status: InvitationStatus;
  effectiveStatus: "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";
  expiresAt: string;
  createdAt: string;
}

export interface DistributorSalesmenDirectoryData {
  salesmen: DistributorSalesmanItem[];
  invitations: SalesmanInvitationItem[];
  beats: string[];
  beatOptions: DistributorBeatOption[];
  retailerOptions: DistributorRetailerOption[];
}

export interface SaveSalesmanRouteAssignmentsInput {
  salesmanId: string;
  beatIds: string[];
  retailerIds: string[];
}

export interface CreateSalesmanInvitationInput {
  fullName: string;
  phone: string;
  email: string;
  beatName?: string;
  dateJoined?: string;
}

export interface UpdateSalesmanInput {
  fullName: string;
  phone: string;
  beatName?: string;
  dateJoined?: string;
  activityStatus: "Active" | "Inactive";
}

export type SalesmanServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function generateInvitationToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  return { rawToken, tokenHash };
}

function buildSalesmanInviteUrl(origin: string, rawToken: string): string {
  const baseUrl = origin.replace(/\/+$/, "");
  return `${baseUrl}/invite/salesman?token=${encodeURIComponent(rawToken)}`;
}

function splitFullName(fullName: string): {
  firstName: string;
  lastName: string;
} {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return { firstName: "", lastName: "" };
  }
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: "-" };
  }
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

function mapDbActivityStatus(
  activityStatus: SalesmanActivityStatus | undefined,
  userStatus: UserStatus
): UiActivityStatus {
  if (userStatus === "DISABLED" || activityStatus === "INACTIVE") {
    return "Inactive";
  }
  if (activityStatus === "IDLE") {
    return "Idle";
  }
  return "Active";
}

function formatLastActive(lastActiveAt: Date | null, userStatus: UserStatus): string {
  if (userStatus === "DISABLED") {
    return "Deactivated";
  }
  if (!lastActiveAt) {
    return "Not active yet";
  }
  const now = new Date();
  const isToday =
    lastActiveAt.getFullYear() === now.getFullYear() &&
    lastActiveAt.getMonth() === now.getMonth() &&
    lastActiveAt.getDate() === now.getDate();

  const timeStr = lastActiveAt.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  if (isToday) {
    return `Today, ${timeStr}`;
  }

  const dateStr = lastActiveAt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  return `${dateStr}, ${timeStr}`;
}

function parseSalesmanMetadata(metadata: Prisma.JsonValue | null) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return {
      salesmanCode: "SM-KTM-01",
      assignedBeatId: null as string | null,
      assignedBeatName: "Unassigned",
      dateJoined: "",
    };
  }
  const record = metadata as Record<string, unknown>;
  const str = (k: string, fallback = "") =>
    typeof record[k] === "string" && record[k].trim().length > 0
      ? record[k].trim()
      : fallback;
  const opt = (k: string) => {
    const val = typeof record[k] === "string" ? record[k].trim() : "";
    return val.length > 0 ? val : null;
  };
  return {
    salesmanCode: str("salesmanCode", "SM-KTM-01"),
    assignedBeatId: opt("assignedBeatId"),
    assignedBeatName: str("assignedBeatName", "Unassigned"),
    dateJoined: str("dateJoined"),
  };
}

async function resolveOrCreateBeatForDistributor(
  organizationId: string,
  beatName: string
): Promise<{ id: string; name: string } | null> {
  const trimmed = beatName.trim();
  if (!trimmed) return null;

  const existing = await prisma.beat.findFirst({
    where: {
      organizationId,
      name: { equals: trimmed, mode: "insensitive" },
    },
    select: { id: true, name: true },
  });
  if (existing) {
    return existing;
  }

  const prefix = trimmed
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 12);
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  const code = `BEAT-${prefix || "AREA"}-${suffix}`;

  const created = await prisma.beat.create({
    data: {
      organizationId,
      code,
      name: trimmed,
      area: trimmed,
      status: "ACTIVE",
    },
    select: { id: true, name: true },
  });

  return created;
}

async function computeNextSalesmanCode(organizationId: string): Promise<string> {
  const [profiles, pendingInvites] = await Promise.all([
    prisma.salesmanProfile.findMany({
      where: { organizationId },
      select: { salesmanCode: true },
    }),
    prisma.userInvitation.findMany({
      where: {
        organizationId,
        invitationType: "SALESMAN",
        status: "PENDING",
        expiresAt: { gt: new Date() },
      },
      select: { metadata: true },
    }),
  ]);

  let maxNum = 0;
  const checkCode = (code: string) => {
    const match = code.match(/SM-KTM-(\d+)/i);
    if (match) {
      const parsed = parseInt(match[1], 10);
      if (!isNaN(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  };

  for (const p of profiles) {
    checkCode(p.salesmanCode);
  }
  for (const inv of pendingInvites) {
    const meta = parseSalesmanMetadata(inv.metadata);
    checkCode(meta.salesmanCode);
  }

  return `SM-KTM-${String(maxNum + 1).padStart(2, "0")}`;
}

export async function listDistributorSalesmenData(
  organizationId: string
): Promise<DistributorSalesmenDirectoryData> {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [users, invitations, beats, retailers, ordersThisMonth] = await Promise.all([
    prisma.user.findMany({
      where: {
        organizationId,
        role: "SALESMAN",
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        employeeCode: true,
        status: true,
        lastActiveAt: true,
        createdAt: true,
        salesmanProfile: {
          select: {
            salesmanCode: true,
            dateJoined: true,
            activityStatus: true,
            assignedBeatId: true,
            assignedBeat: {
              select: {
                id: true,
                code: true,
                name: true,
                area: true,
              },
            },
          },
        },
        beatAssignments: {
          where: {
            beat: { status: "ACTIVE" },
          },
          select: {
            beat: {
              select: {
                id: true,
                code: true,
                name: true,
                area: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
        assignedRetailers: {
          where: {
            status: "ACTIVE",
          },
          select: {
            id: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.userInvitation.findMany({
      where: {
        organizationId,
        invitationType: "SALESMAN",
        status: { in: ["PENDING", "EXPIRED"] },
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        status: true,
        expiresAt: true,
        createdAt: true,
        metadata: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.beat.findMany({
      where: {
        organizationId,
        status: "ACTIVE",
      },
      select: {
        id: true,
        code: true,
        name: true,
        area: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.retailer.findMany({
      where: {
        organizationId,
        status: "ACTIVE",
      },
      select: {
        id: true,
        code: true,
        name: true,
        proprietorName: true,
        phone: true,
        area: true,
        beatId: true,
        beat: {
          select: {
            name: true,
          },
        },
        assignedSalesmanId: true,
        assignedSalesman: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.retailerOrder.findMany({
      where: {
        organizationId,
        orderDate: { gte: startOfMonth },
        status: { not: "CANCELLED" },
      },
      select: {
        salesmanId: true,
        orderDate: true,
        totalCases: true,
      },
    }),
  ]);

  const metricsMap = new Map<
    string,
    { ordersToday: number; ordersThisMonth: number; totalCasesBooked: number }
  >();

  for (const order of ordersThisMonth) {
    const entry = metricsMap.get(order.salesmanId) ?? {
      ordersToday: 0,
      ordersThisMonth: 0,
      totalCasesBooked: 0,
    };
    entry.ordersThisMonth += 1;
    entry.totalCasesBooked += Number(order.totalCases);
    if (order.orderDate >= startOfToday) {
      entry.ordersToday += 1;
    }
    metricsMap.set(order.salesmanId, entry);
  }

  const salesmen: DistributorSalesmanItem[] = users.map((u) => {
    const profile = u.salesmanProfile;
    const metrics = metricsMap.get(u.id) ?? {
      ordersToday: 0,
      ordersThisMonth: 0,
      totalCasesBooked: 0,
    };
    const fullName = [u.firstName, u.lastName]
      .filter((p) => p && p !== "-")
      .join(" ")
      .trim();

    const assignedBeatMap = new Map<string, DistributorBeatOption>();
    for (const ba of u.beatAssignments) {
      assignedBeatMap.set(ba.beat.id, ba.beat);
    }
    if (assignedBeatMap.size === 0 && profile?.assignedBeat) {
      assignedBeatMap.set(profile.assignedBeat.id, profile.assignedBeat);
    }
    const assignedBeats = Array.from(assignedBeatMap.values());
    const assignedBeatIds = assignedBeats.map((b) => b.id);
    const assignedRetailerIds = u.assignedRetailers.map((r) => r.id);

    return {
      id: u.id,
      code: profile?.salesmanCode ?? u.employeeCode ?? "SM-000",
      fullName: fullName || u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      phone: u.phone ?? "—",
      email: u.email,
      assignedBeat:
        assignedBeats.length > 0
          ? assignedBeats.map((b) => b.name).join(", ")
          : "Unassigned",
      assignedBeatId: assignedBeatIds[0] ?? profile?.assignedBeatId ?? null,
      assignedBeats,
      assignedBeatIds,
      assignedRetailerIds,
      assignedRetailerCount: assignedRetailerIds.length,
      ordersToday: metrics.ordersToday,
      lastActive: formatLastActive(u.lastActiveAt, u.status),
      activityStatus: mapDbActivityStatus(profile?.activityStatus, u.status),
      userStatus: u.status,
      ordersThisMonth: metrics.ordersThisMonth,
      totalCasesBooked: Math.round(metrics.totalCasesBooked),
      joinedDate: (profile?.dateJoined ?? u.createdAt).toISOString().split("T")[0],
    };
  });

  const mappedInvitations: SalesmanInvitationItem[] = invitations.map((inv) => {
    const meta = parseSalesmanMetadata(inv.metadata);
    const fullName = [inv.firstName, inv.lastName]
      .filter((p) => p && p !== "-")
      .join(" ")
      .trim();
    const effectiveStatus =
      inv.status === "PENDING" && inv.expiresAt <= now
        ? "EXPIRED"
        : inv.status;

    return {
      id: inv.id,
      email: inv.email,
      fullName: fullName || inv.email,
      firstName: inv.firstName ?? "",
      lastName: inv.lastName ?? "",
      phone: inv.phone ?? "",
      salesmanCode: meta.salesmanCode,
      assignedBeat: meta.assignedBeatName,
      dateJoined: meta.dateJoined || inv.createdAt.toISOString().split("T")[0],
      status: inv.status,
      effectiveStatus,
      expiresAt: inv.expiresAt.toISOString(),
      createdAt: inv.createdAt.toISOString(),
    };
  });

  const retailerOptions: DistributorRetailerOption[] = retailers.map((r) => {
    const assignedName = r.assignedSalesman
      ? [r.assignedSalesman.firstName, r.assignedSalesman.lastName]
          .filter((p) => p && p !== "-")
          .join(" ")
          .trim() || r.assignedSalesman.email
      : null;
    return {
      id: r.id,
      code: r.code,
      name: r.name,
      proprietorName: r.proprietorName,
      phone: r.phone,
      area: r.area,
      beatId: r.beatId,
      beatName: r.beat?.name ?? null,
      assignedSalesmanId: r.assignedSalesmanId,
      assignedSalesmanName: assignedName,
    };
  });

  return {
    salesmen,
    invitations: mappedInvitations,
    beats: beats.map((b) => b.name),
    beatOptions: beats,
    retailerOptions,
  };
}

export async function createSalesmanInvitation(params: {
  actorUserId: string;
  organizationId: string;
  distributorName: string;
  origin: string;
  input: CreateSalesmanInvitationInput;
}): Promise<
  SalesmanServiceResult<{
    invitation: SalesmanInvitationItem;
    invitationUrl: string;
    emailSent: boolean;
  }>
> {
  const { actorUserId, organizationId, distributorName, origin, input } = params;

  const trimmedName = input.fullName.trim();
  const trimmedPhone = input.phone.trim();
  const normalizedEmail = input.email.trim().toLowerCase();
  const trimmedBeat = input.beatName?.trim() ?? "";
  const dateJoined =
    input.dateJoined?.trim() || new Date().toISOString().split("T")[0];

  if (!trimmedName) {
    return { ok: false, error: "Full Name is required." };
  }
  if (!isValidNepalPhone(trimmedPhone)) {
    return {
      ok: false,
      error: "Enter a valid Nepal phone number (e.g. +977 98XXXXXXXX).",
    };
  }
  if (!isValidEmail(normalizedEmail)) {
    return { ok: false, error: "Please enter a valid Email Address." };
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });
  if (existingUser) {
    return {
      ok: false,
      error: "A user account with this email address already exists.",
    };
  }

  const now = new Date();
  const existingPendingInvite = await prisma.userInvitation.findFirst({
    where: {
      email: normalizedEmail,
      status: "PENDING",
      expiresAt: { gt: now },
    },
    select: { id: true },
  });
  if (existingPendingInvite) {
    return {
      ok: false,
      error: "An active invitation has already been sent to this email address.",
    };
  }

  const beat = await resolveOrCreateBeatForDistributor(
    organizationId,
    trimmedBeat
  );
  const salesmanCode = await computeNextSalesmanCode(organizationId);
  const { firstName, lastName } = splitFullName(trimmedName);
  const { rawToken, tokenHash } = generateInvitationToken();
  const expiresAt = new Date(now.getTime() + INVITATION_EXPIRY_MS);

  const created = await prisma.userInvitation.create({
    data: {
      invitationType: "SALESMAN",
      organizationId,
      email: normalizedEmail,
      firstName,
      lastName,
      phone: trimmedPhone,
      role: "SALESMAN",
      tokenHash,
      status: "PENDING",
      expiresAt,
      invitedById: actorUserId,
      metadata: {
        salesmanCode,
        assignedBeatId: beat?.id ?? null,
        assignedBeatName: beat?.name ?? (trimmedBeat || "Unassigned"),
        dateJoined,
      },
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      status: true,
      expiresAt: true,
      createdAt: true,
      metadata: true,
    },
  });

  const invitationUrl = buildSalesmanInviteUrl(origin, rawToken);
  const emailResult = await sendSalesmanInvitationEmail({
    to: normalizedEmail,
    salesmanName: trimmedName,
    distributorName,
    salesmanCode,
    assignedBeatName: beat?.name ?? (trimmedBeat || null),
    invitationUrl,
    expiresAt,
  });

  await recordPlatformAuditLog({
    actorUserId,
    organizationId,
    action: "SALESMAN_INVITED",
    entityType: "UserInvitation",
    entityId: created.id,
    metadata: {
      email: normalizedEmail,
      salesmanCode,
      assignedBeatName: beat?.name ?? null,
      emailSent: emailResult.sent,
    },
  });

  const meta = parseSalesmanMetadata(created.metadata);

  return {
    ok: true,
    data: {
      invitation: {
        id: created.id,
        email: created.email,
        fullName: trimmedName,
        firstName: created.firstName ?? firstName,
        lastName: created.lastName ?? lastName,
        phone: created.phone ?? trimmedPhone,
        salesmanCode: meta.salesmanCode,
        assignedBeat: meta.assignedBeatName,
        dateJoined: meta.dateJoined || dateJoined,
        status: created.status,
        effectiveStatus: "PENDING",
        expiresAt: created.expiresAt.toISOString(),
        createdAt: created.createdAt.toISOString(),
      },
      invitationUrl,
      emailSent: emailResult.sent,
    },
  };
}

export async function resendSalesmanInvitation(params: {
  actorUserId: string;
  organizationId: string;
  distributorName: string;
  invitationId: string;
  origin: string;
}): Promise<
  SalesmanServiceResult<{
    invitationId: string;
    invitationUrl: string;
    emailSent: boolean;
    expiresAt: string;
  }>
> {
  const { actorUserId, organizationId, distributorName, invitationId, origin } =
    params;

  const invitation = await prisma.userInvitation.findFirst({
    where: {
      id: invitationId,
      organizationId,
      invitationType: "SALESMAN",
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      status: true,
      metadata: true,
    },
  });

  if (!invitation) {
    return { ok: false, error: "Salesman invitation not found." };
  }

  if (invitation.status === "ACCEPTED") {
    return {
      ok: false,
      error: "This invitation has already been accepted.",
    };
  }

  if (invitation.status === "REVOKED") {
    return {
      ok: false,
      error: "Revoked invitations cannot be resent. Create a new invitation.",
    };
  }

  const { rawToken, tokenHash } = generateInvitationToken();
  const expiresAt = new Date(Date.now() + INVITATION_EXPIRY_MS);

  await prisma.userInvitation.update({
    where: { id: invitation.id },
    data: {
      tokenHash,
      status: "PENDING",
      expiresAt,
    },
  });

  const meta = parseSalesmanMetadata(invitation.metadata);
  const salesmanName = [invitation.firstName, invitation.lastName]
    .filter((p) => p && p !== "-")
    .join(" ")
    .trim();
  const invitationUrl = buildSalesmanInviteUrl(origin, rawToken);

  const emailResult = await sendSalesmanInvitationEmail({
    to: invitation.email,
    salesmanName: salesmanName || invitation.email,
    distributorName,
    salesmanCode: meta.salesmanCode,
    assignedBeatName:
      meta.assignedBeatName === "Unassigned" ? null : meta.assignedBeatName,
    invitationUrl,
    expiresAt,
  });

  await recordPlatformAuditLog({
    actorUserId,
    organizationId,
    action: "SALESMAN_INVITATION_RESENT",
    entityType: "UserInvitation",
    entityId: invitation.id,
    metadata: {
      email: invitation.email,
      emailSent: emailResult.sent,
    },
  });

  return {
    ok: true,
    data: {
      invitationId: invitation.id,
      invitationUrl,
      emailSent: emailResult.sent,
      expiresAt: expiresAt.toISOString(),
    },
  };
}

export async function revokeSalesmanInvitation(params: {
  actorUserId: string;
  organizationId: string;
  invitationId: string;
}): Promise<SalesmanServiceResult<{ invitationId: string }>> {
  const { actorUserId, organizationId, invitationId } = params;

  const invitation = await prisma.userInvitation.findFirst({
    where: {
      id: invitationId,
      organizationId,
      invitationType: "SALESMAN",
    },
    select: {
      id: true,
      email: true,
      status: true,
    },
  });

  if (!invitation) {
    return { ok: false, error: "Salesman invitation not found." };
  }

  if (invitation.status === "ACCEPTED") {
    return {
      ok: false,
      error: "Accepted invitations cannot be revoked.",
    };
  }

  if (invitation.status === "REVOKED") {
    return { ok: true, data: { invitationId: invitation.id } };
  }

  await prisma.userInvitation.update({
    where: { id: invitation.id },
    data: { status: "REVOKED" },
  });

  await recordPlatformAuditLog({
    actorUserId,
    organizationId,
    action: "SALESMAN_INVITATION_REVOKED",
    entityType: "UserInvitation",
    entityId: invitation.id,
    metadata: { email: invitation.email },
  });

  return { ok: true, data: { invitationId: invitation.id } };
}

export async function updateDistributorSalesman(params: {
  actorUserId: string;
  organizationId: string;
  salesmanUserId: string;
  input: UpdateSalesmanInput;
}): Promise<SalesmanServiceResult<{ salesmanId: string }>> {
  const { actorUserId, organizationId, salesmanUserId, input } = params;

  const trimmedName = input.fullName.trim();
  const trimmedPhone = input.phone.trim();
  const trimmedBeat = input.beatName?.trim() ?? "";
  const hasBeatUpdate = input.beatName !== undefined && trimmedBeat !== "";

  if (!trimmedName) {
    return { ok: false, error: "Full Name is required." };
  }
  if (!isValidNepalPhone(trimmedPhone)) {
    return {
      ok: false,
      error: "Enter a valid Nepal phone number (e.g. +977 98XXXXXXXX).",
    };
  }

  const existing = await prisma.user.findFirst({
    where: {
      id: salesmanUserId,
      organizationId,
      role: "SALESMAN",
    },
    select: {
      id: true,
      status: true,
      salesmanProfile: {
        select: {
          id: true,
          salesmanCode: true,
          dateJoined: true,
          activityStatus: true,
        },
      },
    },
  });

  if (!existing) {
    return { ok: false, error: "Salesman not found in your organization." };
  }

  const beat = hasBeatUpdate
    ? await resolveOrCreateBeatForDistributor(organizationId, trimmedBeat)
    : null;
  const { firstName, lastName } = splitFullName(trimmedName);

  const nextUserStatus: UserStatus =
    input.activityStatus === "Inactive" ? "DISABLED" : "ACTIVE";
  const nextActivityStatus: SalesmanActivityStatus =
    input.activityStatus === "Inactive" ? "INACTIVE" : "ACTIVE";

  const parsedDate = input.dateJoined ? new Date(input.dateJoined) : null;
  const dateJoined =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate
      : existing.salesmanProfile?.dateJoined ?? new Date();

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: existing.id },
      data: {
        firstName,
        lastName,
        phone: trimmedPhone,
        status: nextUserStatus,
      },
    });

    if (existing.salesmanProfile) {
      await tx.salesmanProfile.update({
        where: { id: existing.salesmanProfile.id },
        data: {
          ...(hasBeatUpdate ? { assignedBeatId: beat?.id ?? null } : {}),
          dateJoined,
          activityStatus: nextActivityStatus,
        },
      });
    } else {
      const code = await computeNextSalesmanCode(organizationId);
      await tx.salesmanProfile.create({
        data: {
          userId: existing.id,
          organizationId,
          salesmanCode: code,
          dateJoined,
          assignedBeatId: beat?.id ?? null,
          activityStatus: nextActivityStatus,
        },
      });
    }

    if (beat) {
      await tx.salesmanBeatAssignment.createMany({
        data: [
          {
            organizationId,
            salesmanId: existing.id,
            beatId: beat.id,
            assignedById: actorUserId,
          },
        ],
        skipDuplicates: true,
      });
    }
  });

  const statusChanged = existing.status !== nextUserStatus;

  await recordPlatformAuditLog({
    actorUserId,
    organizationId,
    action: statusChanged ? "SALESMAN_STATUS_UPDATED" : "SALESMAN_UPDATED",
    entityType: "User",
    entityId: existing.id,
    metadata: {
      fullName: trimmedName,
      ...(beat ? { assignedBeatName: beat.name } : {}),
      userStatus: nextUserStatus,
      activityStatus: nextActivityStatus,
    },
  });

  return { ok: true, data: { salesmanId: existing.id } };
}

export async function saveDistributorSalesmanAssignments(params: {
  actorUserId: string;
  organizationId: string;
  input: SaveSalesmanRouteAssignmentsInput;
}): Promise<
  SalesmanServiceResult<{
    salesmanId: string;
    assignedBeatCount: number;
    assignedRetailerCount: number;
    reassignedCount: number;
    unassignedCount: number;
  }>
> {
  const { actorUserId, organizationId, input } = params;
  const salesmanId = input.salesmanId?.trim();
  if (!salesmanId) {
    return { ok: false, error: "Please select a salesman." };
  }

  const uniqueBeatIds = Array.from(
    new Set((input.beatIds ?? []).map((id) => id.trim()).filter(Boolean))
  );
  const uniqueRetailerIds = Array.from(
    new Set((input.retailerIds ?? []).map((id) => id.trim()).filter(Boolean))
  );

  const salesman = await prisma.user.findFirst({
    where: {
      id: salesmanId,
      organizationId,
      role: "SALESMAN",
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      salesmanProfile: {
        select: { id: true },
      },
    },
  });

  if (!salesman) {
    return { ok: false, error: "Salesman not found in your organization." };
  }

  if (uniqueBeatIds.length > 0) {
    const validBeats = await prisma.beat.findMany({
      where: {
        organizationId,
        status: "ACTIVE",
        id: { in: uniqueBeatIds },
      },
      select: { id: true },
    });
    if (validBeats.length !== uniqueBeatIds.length) {
      return {
        ok: false,
        error:
          "One or more selected beats do not belong to your organization or are inactive.",
      };
    }
  }

  if (uniqueRetailerIds.length > 0) {
    const validRetailers = await prisma.retailer.findMany({
      where: {
        organizationId,
        status: "ACTIVE",
        id: { in: uniqueRetailerIds },
      },
      select: { id: true },
    });
    if (validRetailers.length !== uniqueRetailerIds.length) {
      return {
        ok: false,
        error:
          "One or more selected retailers do not belong to your organization or are inactive.",
      };
    }
  }

  const now = new Date();

  const summary = await prisma.$transaction(async (tx) => {
    // 1. Sync SalesmanBeatAssignment (prevent duplicates, support multiple beats)
    await tx.salesmanBeatAssignment.deleteMany({
      where: {
        organizationId,
        salesmanId,
        ...(uniqueBeatIds.length > 0
          ? { beatId: { notIn: uniqueBeatIds } }
          : {}),
      },
    });

    if (uniqueBeatIds.length > 0) {
      await tx.salesmanBeatAssignment.createMany({
        data: uniqueBeatIds.map((beatId) => ({
          organizationId,
          salesmanId,
          beatId,
          assignedById: actorUserId,
        })),
        skipDuplicates: true,
      });
    }

    if (salesman.salesmanProfile) {
      await tx.salesmanProfile.update({
        where: { id: salesman.salesmanProfile.id },
        data: {
          assignedBeatId: uniqueBeatIds[0] ?? null,
        },
      });
    }

    // 2. Sync Retailer.assignedSalesmanId (1 salesman per retailer, reassign without duplicates)
    const currentlyAssigned = await tx.retailer.findMany({
      where: {
        organizationId,
        assignedSalesmanId: salesmanId,
      },
      select: { id: true },
    });

    const selectedRetailerSet = new Set(uniqueRetailerIds);
    const toUnassignIds = currentlyAssigned
      .map((r) => r.id)
      .filter((id) => !selectedRetailerSet.has(id));

    const toReassignFromOther =
      uniqueRetailerIds.length > 0
        ? await tx.retailer.count({
            where: {
              organizationId,
              id: { in: uniqueRetailerIds },
              assignedSalesmanId: { not: null },
              NOT: { assignedSalesmanId: salesmanId },
            },
          })
        : 0;

    if (toUnassignIds.length > 0) {
      await tx.retailer.updateMany({
        where: {
          organizationId,
          id: { in: toUnassignIds },
          assignedSalesmanId: salesmanId,
        },
        data: {
          assignedSalesmanId: null,
          assignedAt: null,
        },
      });
    }

    if (uniqueRetailerIds.length > 0) {
      await tx.retailer.updateMany({
        where: {
          organizationId,
          id: { in: uniqueRetailerIds },
        },
        data: {
          assignedSalesmanId: salesmanId,
          assignedAt: now,
        },
      });
    }

    return {
      salesmanId,
      assignedBeatCount: uniqueBeatIds.length,
      assignedRetailerCount: uniqueRetailerIds.length,
      reassignedCount: toReassignFromOther,
      unassignedCount: toUnassignIds.length,
    };
  });

  await recordPlatformAuditLog({
    actorUserId,
    organizationId,
    action: "SALESMAN_ROUTE_ASSIGNMENTS_UPDATED",
    entityType: "User",
    entityId: salesmanId,
    metadata: {
      beatIds: uniqueBeatIds,
      retailerIds: uniqueRetailerIds,
      assignedBeatCount: summary.assignedBeatCount,
      assignedRetailerCount: summary.assignedRetailerCount,
      reassignedCount: summary.reassignedCount,
      unassignedCount: summary.unassignedCount,
    },
  });

  return { ok: true, data: summary };
}
