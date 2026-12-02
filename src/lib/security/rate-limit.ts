import { prisma } from "@/lib/prisma";

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  remaining: number;
  resetAt: Date;
  retryAfterSeconds: number;
}

export async function consumeRateLimit(params: {
  key: string;
  maxRequests: number;
  windowMs: number;
}): Promise<RateLimitResult> {
  const { key, maxRequests, windowMs } = params;

  const rows = await prisma.$queryRaw<
    Array<{ count: number; expiresAt: Date }>
  >`
    INSERT INTO "RateLimitBucket" ("key", "count", "windowStart", "expiresAt", "updatedAt")
    VALUES (${key}, 1, NOW(), NOW() + (${windowMs} * INTERVAL '1 millisecond'), NOW())
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "RateLimitBucket"."expiresAt" <= NOW() THEN 1
        ELSE "RateLimitBucket"."count" + 1
      END,
      "windowStart" = CASE
        WHEN "RateLimitBucket"."expiresAt" <= NOW() THEN NOW()
        ELSE "RateLimitBucket"."windowStart"
      END,
      "expiresAt" = CASE
        WHEN "RateLimitBucket"."expiresAt" <= NOW() THEN NOW() + (${windowMs} * INTERVAL '1 millisecond')
        ELSE "RateLimitBucket"."expiresAt"
      END,
      "updatedAt" = NOW()
    RETURNING "count", "expiresAt";
  `;

  const row = rows[0];
  const count = Number(row?.count ?? 1);
  const resetAt = row?.expiresAt ? new Date(row.expiresAt) : new Date(Date.now() + windowMs);
  const allowed = count <= maxRequests;
  const remaining = Math.max(0, maxRequests - count);
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((resetAt.getTime() - Date.now()) / 1000)
  );

  return {
    allowed,
    count,
    remaining,
    resetAt,
    retryAfterSeconds,
  };
}

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}

export async function cleanupExpiredRateLimits(): Promise<number> {
  const deleted = await prisma.rateLimitBucket.deleteMany({
    where: {
      expiresAt: {
        lt: new Date(),
      },
    },
  });
  return deleted.count;
}
