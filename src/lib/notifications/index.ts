import type { NotificationType, UserRole } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

/**
 * Notifications that the bell shows.
 *
 * Each row belongs to one user. A portal action writes a row for every person
 * who must know about it. The open page receives the new row through the
 * `/api/notifications/stream` event stream, so the bell updates without a
 * reload.
 */

export interface NotificationPayload {
  type: NotificationType;
  title: string;
  message: string;
  entityType?: string | null;
  entityId?: string | null;
}

export interface NotificationEntry extends NotificationPayload {
  userId: string;
  organizationId?: string | null;
}

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  entityType: string | null;
  entityId: string | null;
  isRead: boolean;
  createdAt: string;
  href: string | null;
}

export interface NotificationSnapshot {
  items: NotificationItem[];
  unreadCount: number;
}

/**
 * Where a notification sends the reader. The same row can open a different
 * page for a company admin and a distributor admin, so the path is picked from
 * the role of the reader, not from the writer.
 */
export function resolveNotificationHref(
  type: NotificationType,
  role: UserRole
): string | null {
  if (role === "PLATFORM_ADMIN") {
    switch (type) {
      case "APPLICATION_STATUS":
        return "/platform-admin/applications";
      case "CONNECTION_REQUEST":
        return "/platform-admin/companies";
      case "INVITATION":
        return "/platform-admin/users";
      default:
        return "/platform-admin";
    }
  }

  if (role === "SALESMAN") {
    switch (type) {
      case "ORDER_STATUS":
        return "/salesman/orders";
      case "LOW_STOCK":
      case "EXPIRY_ALERT":
        return "/salesman/retailers";
      default:
        return "/salesman";
    }
  }

  if (role === "DISTRIBUTOR_ADMIN") {
    switch (type) {
      case "ORDER_STATUS":
        return "/distributor/orders";
      case "DISPATCH_ALERT":
      case "GOODS_RECEIPT_DISCREPANCY":
        return "/distributor/receipts";
      case "INVITATION":
        return "/distributor/salesmen";
      case "LOW_STOCK":
      case "EXPIRY_ALERT":
        return "/distributor/inventory";
      default:
        return "/distributor";
    }
  }

  switch (type) {
    case "ORDER_STATUS":
      return "/company-admin/orders";
    case "DISPATCH_ALERT":
    case "GOODS_RECEIPT_DISCREPANCY":
      return "/company-admin/transfers";
    case "CONNECTION_REQUEST":
      return "/company-admin/distributors";
    case "INVITATION":
      return "/company-admin/distributors";
    case "LOW_STOCK":
    case "EXPIRY_ALERT":
      return "/company-admin/inventory";
    default:
      return "/company-admin";
  }
}

/**
 * Writes notification rows. A failed notification must never fail the business
 * action that caused it, so errors are logged and swallowed.
 */
export async function createNotifications(
  entries: NotificationEntry[]
): Promise<void> {
  if (entries.length === 0) return;

  try {
    await prisma.notification.createMany({
      data: entries.map((entry) => ({
        userId: entry.userId,
        organizationId: entry.organizationId ?? null,
        type: entry.type,
        title: entry.title,
        message: entry.message,
        entityType: entry.entityType ?? null,
        entityId: entry.entityId ?? null,
      })),
    });
  } catch (error) {
    console.error("[Notifications] Could not write notifications:", error);
  }
}

/** Sends one notification to every user listed by id. */
export async function notifyUserIds(
  userIds: string[],
  payload: NotificationPayload & { organizationId?: string | null }
): Promise<void> {
  const unique = Array.from(new Set(userIds)).filter(Boolean);
  if (unique.length === 0) return;

  await createNotifications(
    unique.map((userId) => ({
      userId,
      organizationId: payload.organizationId ?? null,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      entityType: payload.entityType ?? null,
      entityId: payload.entityId ?? null,
    }))
  );
}

/** Sends one notification to every active user with one of the given roles. */
export async function notifyOrganizationRoles(params: {
  organizationId: string;
  roles: UserRole[];
  type: NotificationType;
  title: string;
  message: string;
  entityType?: string | null;
  entityId?: string | null;
}): Promise<void> {
  try {
    const users = await prisma.user.findMany({
      where: {
        organizationId: params.organizationId,
        role: { in: params.roles },
        status: "ACTIVE",
      },
      select: { id: true },
    });

    await notifyUserIds(
      users.map((user) => user.id),
      {
        organizationId: params.organizationId,
        type: params.type,
        title: params.title,
        message: params.message,
        entityType: params.entityType ?? null,
        entityId: params.entityId ?? null,
      }
    );
  } catch (error) {
    console.error("[Notifications] Could not find recipients:", error);
  }
}

/** Sends one notification to every platform administrator. */
export async function notifyPlatformAdmins(
  payload: NotificationPayload
): Promise<void> {
  try {
    const admins = await prisma.user.findMany({
      where: { role: "PLATFORM_ADMIN", status: "ACTIVE" },
      select: { id: true, organizationId: true },
    });

    await createNotifications(
      admins.map((admin) => ({
        userId: admin.id,
        organizationId: admin.organizationId,
        type: payload.type,
        title: payload.title,
        message: payload.message,
        entityType: payload.entityType ?? null,
        entityId: payload.entityId ?? null,
      }))
    );
  } catch (error) {
    console.error("[Notifications] Could not find platform admins:", error);
  }
}

export async function listNotifications(
  userId: string,
  role: UserRole,
  limit = 20
): Promise<NotificationItem[]> {
  const rows = await prisma.notification.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }],
    take: limit,
    select: {
      id: true,
      type: true,
      title: true,
      message: true,
      entityType: true,
      entityId: true,
      isRead: true,
      createdAt: true,
    },
  });

  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    title: row.title,
    message: row.message,
    entityType: row.entityType,
    entityId: row.entityId,
    isRead: row.isRead,
    createdAt: row.createdAt.toISOString(),
    href: resolveNotificationHref(row.type, role),
  }));
}

export async function countUnreadNotifications(
  userId: string
): Promise<number> {
  return prisma.notification.count({
    where: { userId, isRead: false },
  });
}

export async function getNotificationSnapshot(
  userId: string,
  role: UserRole
): Promise<NotificationSnapshot> {
  const [items, unreadCount] = await Promise.all([
    listNotifications(userId, role),
    countUnreadNotifications(userId),
  ]);

  return { items, unreadCount };
}

export async function markNotificationRead(
  userId: string,
  notificationId: string
): Promise<void> {
  await prisma.notification.updateMany({
    where: { id: notificationId, userId },
    data: { isRead: true, readAt: new Date() },
  });
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });
}
