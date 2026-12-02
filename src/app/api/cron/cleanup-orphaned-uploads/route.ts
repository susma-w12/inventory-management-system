import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  getAllReferencedApplicationStoragePaths,
  getApplicationsBucket,
} from "@/lib/security/application-storage";
import { DRAFT_PREFIX, DRAFT_TTL_MS } from "@/lib/security/upload-draft";
import { cleanupExpiredRateLimits } from "@/lib/security/rate-limit";

const PAGE_SIZE = 100;
const DELETE_BATCH_SIZE = 100;

function isAuthorizedCronRequest(request: Request): {
  ok: boolean;
  status: number;
  error?: string;
} {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || secret.length < 16) {
    return {
      ok: false,
      status: 500,
      error: "CRON_SECRET environment variable is not configured.",
    };
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const providedBuf = Buffer.from(authHeader, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");

  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return {
      ok: false,
      status: 401,
      error: "Unauthorized.",
    };
  }

  return { ok: true, status: 200 };
}

function getFileCreatedAtMs(item: {
  name: string;
  created_at?: string | null;
  updated_at?: string | null;
}): number | null {
  const timestamp = item.created_at || item.updated_at;
  if (timestamp) {
    const parsed = Date.parse(timestamp);
    if (Number.isFinite(parsed)) return parsed;
  }

  const prefixMatch = /^(\d{13})-/.exec(item.name);
  if (prefixMatch) {
    const parsed = Number(prefixMatch[1]);
    if (Number.isFinite(parsed)) return parsed;
  }

  return null;
}

async function handleCleanup(request: Request) {
  const auth = isAuthorizedCronRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const url = new URL(request.url);
    const dryRun = url.searchParams.get("dryRun") === "true";
    const cutoffMs = Date.now() - DRAFT_TTL_MS;

    const bucket = getApplicationsBucket();
    const supabaseAdmin = createSupabaseAdminClient();
    const referencedPaths = await getAllReferencedApplicationStoragePaths();

    const draftsRoot = DRAFT_PREFIX.replace(/\/$/, "");
    const orphanPaths: string[] = [];
    let scannedDrafts = 0;
    let scannedFiles = 0;
    let skippedReferenced = 0;

    let folderOffset = 0;
    while (true) {
      const { data: draftFolders, error: listFoldersError } =
        await supabaseAdmin.storage.from(bucket).list(draftsRoot, {
          limit: PAGE_SIZE,
          offset: folderOffset,
        });

      if (listFoldersError) {
        console.error(
          "[OrphanCleanup] Failed to list draft folders:",
          listFoldersError
        );
        return NextResponse.json(
          { error: "Failed to list draft storage folders." },
          { status: 500 }
        );
      }

      if (!draftFolders || draftFolders.length === 0) break;

      for (const folder of draftFolders) {
        // In Supabase Storage list(), folders typically have id === null
        if (!folder.name || folder.id !== null) continue;
        scannedDrafts += 1;
        const folderPath = `${draftsRoot}/${folder.name}`;

        let fileOffset = 0;
        while (true) {
          const { data: files, error: listFilesError } =
            await supabaseAdmin.storage.from(bucket).list(folderPath, {
              limit: PAGE_SIZE,
              offset: fileOffset,
            });

          if (listFilesError) {
            console.error(
              `[OrphanCleanup] Failed to list files in ${folderPath}:`,
              listFilesError
            );
            break;
          }

          if (!files || files.length === 0) break;

          for (const file of files) {
            if (!file.name || file.id === null) continue;
            scannedFiles += 1;

            const fullPath = `${folderPath}/${file.name}`;
            if (referencedPaths.has(fullPath)) {
              skippedReferenced += 1;
              continue;
            }

            const createdAtMs = getFileCreatedAtMs(file);
            if (createdAtMs !== null && createdAtMs < cutoffMs) {
              orphanPaths.push(fullPath);
            }
          }

          if (files.length < PAGE_SIZE) break;
          fileOffset += PAGE_SIZE;
        }
      }

      if (draftFolders.length < PAGE_SIZE) break;
      folderOffset += PAGE_SIZE;
    }

    let deletedOrphans = 0;
    if (!dryRun && orphanPaths.length > 0) {
      for (let i = 0; i < orphanPaths.length; i += DELETE_BATCH_SIZE) {
        const batch = orphanPaths.slice(i, i + DELETE_BATCH_SIZE);
        const { error: removeError } = await supabaseAdmin.storage
          .from(bucket)
          .remove(batch);

        if (removeError) {
          console.error("[OrphanCleanup] Failed to delete batch:", removeError);
          return NextResponse.json(
            { error: "Failed to delete some orphaned documents." },
            { status: 500 }
          );
        }
        deletedOrphans += batch.length;
      }
    }

    const deletedRateLimitRows = dryRun ? 0 : await cleanupExpiredRateLimits();

    return NextResponse.json({
      success: true,
      dryRun,
      scannedDrafts,
      scannedFiles,
      orphanCandidates: orphanPaths.length,
      deletedOrphans,
      skippedReferenced,
      deletedRateLimitRows,
    });
  } catch (err) {
    console.error("[OrphanCleanup] Unexpected error:", err);
    return NextResponse.json(
      { error: "Unable to complete orphaned upload cleanup." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  return handleCleanup(request);
}

export async function GET(request: Request) {
  return handleCleanup(request);
}
