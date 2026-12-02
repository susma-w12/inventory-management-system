import crypto from "node:crypto";
import type { NextResponse } from "next/server";

export const DRAFT_COOKIE_NAME = "nexora_reg_draft";
export const DRAFT_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const DRAFT_PREFIX = "company-registrations/drafts/";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface VerifiedDraft {
  draftId: string;
  expiresAt: Date;
}

function getUploadDraftSecret(): string {
  const secret = process.env.UPLOAD_DRAFT_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error(
      "UPLOAD_DRAFT_SECRET environment variable must be set and at least 32 characters long."
    );
  }
  return secret;
}

function signPayload(payload: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
}

export function createDraftToken(): {
  draftId: string;
  token: string;
  expiresAt: Date;
} {
  const secret = getUploadDraftSecret();
  const draftId = crypto.randomUUID();
  const expiresAtMs = Date.now() + DRAFT_TTL_MS;
  const payload = `${draftId}.${expiresAtMs}`;
  const signature = signPayload(payload, secret);

  return {
    draftId,
    token: `${payload}.${signature}`,
    expiresAt: new Date(expiresAtMs),
  };
}

export function verifyDraftToken(token: string | undefined | null): VerifiedDraft | null {
  if (!token || typeof token !== "string") {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }

  const [draftId, expiresAtRaw, providedSig] = parts;
  if (!UUID_REGEX.test(draftId)) {
    return null;
  }

  const expiresAtMs = Number(expiresAtRaw);
  if (!Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now()) {
    return null;
  }

  const secret = getUploadDraftSecret();
  const expectedSig = signPayload(`${draftId}.${expiresAtRaw}`, secret);

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  return {
    draftId,
    expiresAt: new Date(expiresAtMs),
  };
}

export function parseCookieHeader(
  cookieHeader: string | null,
  cookieName: string
): string | null {
  if (!cookieHeader) return null;

  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const eqIndex = pair.indexOf("=");
    if (eqIndex === -1) continue;
    const key = pair.slice(0, eqIndex).trim();
    if (key === cookieName) {
      const value = pair.slice(eqIndex + 1).trim();
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }

  return null;
}

export function readDraftFromRequest(request: Request): VerifiedDraft | null {
  const token = parseCookieHeader(
    request.headers.get("cookie"),
    DRAFT_COOKIE_NAME
  );
  return verifyDraftToken(token);
}

export function setDraftCookie(
  response: NextResponse,
  token: string,
  expiresAt: Date
): void {
  response.cookies.set({
    name: DRAFT_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export function clearDraftCookie(response: NextResponse): void {
  response.cookies.set({
    name: DRAFT_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function buildDraftStoragePath(
  draftId: string,
  originalFileName: string
): string {
  const baseName = originalFileName.split(/[\\/]/).pop() || "document";
  const sanitized = baseName.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "");
  const safeName = sanitized || "document";
  return `${DRAFT_PREFIX}${draftId}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;
}

export function isStoragePathOwnedByDraft(
  storagePath: string,
  draftId: string
): boolean {
  if (!storagePath || typeof storagePath !== "string") return false;
  if (!UUID_REGEX.test(draftId)) return false;

  const expectedPrefix = `${DRAFT_PREFIX}${draftId}/`;
  if (!storagePath.startsWith(expectedPrefix)) return false;

  const remainder = storagePath.slice(expectedPrefix.length);
  if (
    !remainder ||
    remainder.includes("/") ||
    remainder.includes("\\") ||
    remainder.includes("..")
  ) {
    return false;
  }

  return true;
}
