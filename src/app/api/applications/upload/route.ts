import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
} from "@/lib/validations/auth";
import {
  buildDraftStoragePath,
  createDraftToken,
  isStoragePathOwnedByDraft,
  readDraftFromRequest,
  setDraftCookie,
} from "@/lib/security/upload-draft";
import { validateDocumentContent } from "@/lib/security/file-signature";
import { consumeRateLimit, getClientIp } from "@/lib/security/rate-limit";
import {
  getApplicationsBucket,
  isStoragePathReferencedByApplication,
} from "@/lib/security/application-storage";

const VALID_DOC_TYPES = [
  "REGISTRATION_CERT",
  "PAN_VAT_CERT",
  "TAX_CLEARANCE",
] as const;

const UPLOAD_IP_LIMIT = 25;
const UPLOAD_IP_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const UPLOAD_DRAFT_LIMIT = 30;
const UPLOAD_DRAFT_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours
const DELETE_IP_LIMIT = 60;

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const ipLimit = await consumeRateLimit({
      key: `upload:ip:${clientIp}`,
      maxRequests: UPLOAD_IP_LIMIT,
      windowMs: UPLOAD_IP_WINDOW_MS,
    });

    if (!ipLimit.allowed) {
      return NextResponse.json(
        {
          error:
            "Too many document upload attempts. Please wait a few minutes and try again.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(ipLimit.retryAfterSeconds),
          },
        }
      );
    }

    const existingDraft = readDraftFromRequest(request);
    const newDraft = existingDraft ? null : createDraftToken();
    const draftId = existingDraft?.draftId ?? newDraft!.draftId;

    const draftLimit = await consumeRateLimit({
      key: `upload:draft:${draftId}`,
      maxRequests: UPLOAD_DRAFT_LIMIT,
      windowMs: UPLOAD_DRAFT_WINDOW_MS,
    });

    if (!draftLimit.allowed) {
      return NextResponse.json(
        {
          error:
            "Upload limit reached for this registration session. Please remove unused files or start a new session.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(draftLimit.retryAfterSeconds),
          },
        }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const docType = formData.get("docType");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No document file provided." },
        { status: 400 }
      );
    }

    if (
      typeof docType !== "string" ||
      !VALID_DOC_TYPES.includes(docType as (typeof VALID_DOC_TYPES)[number])
    ) {
      return NextResponse.json(
        { error: "Invalid document type specified." },
        { status: 400 }
      );
    }

    if (
      !ALLOWED_DOCUMENT_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_DOCUMENT_MIME_TYPES)[number]
      )
    ) {
      return NextResponse.json(
        { error: "Only PDF, JPG, and PNG files are allowed." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_DOCUMENT_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Document size must be between 1 byte and 5 MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (buffer.byteLength <= 0 || buffer.byteLength > MAX_DOCUMENT_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Document size must be between 1 byte and 5 MB." },
        { status: 400 }
      );
    }

    const contentValidation = validateDocumentContent(buffer, file.type);
    if (!contentValidation.valid) {
      return NextResponse.json(
        { error: contentValidation.error },
        { status: 400 }
      );
    }

    const bucket = getApplicationsBucket();
    const storagePath = buildDraftStoragePath(draftId, file.name);

    const supabaseAdmin = createSupabaseAdminClient();
    const { error: uploadError } = await supabaseAdmin.storage
      .from(bucket)
      .upload(storagePath, buffer, {
        contentType: contentValidation.detectedMimeType,
        upsert: false,
      });

    if (uploadError) {
      console.error("[DocumentUpload] Supabase storage error:", uploadError);
      return NextResponse.json(
        {
          error: `Document upload failed: ${uploadError.message}. Ensure Supabase Storage bucket "${bucket}" exists.`,
        },
        { status: 500 }
      );
    }

    const response = NextResponse.json({
      docType,
      fileName: file.name,
      mimeType: contentValidation.detectedMimeType,
      sizeBytes: buffer.byteLength,
      bucket,
      storagePath,
      uploadedAt: new Date().toISOString(),
    });

    if (newDraft) {
      setDraftCookie(response, newDraft.token, newDraft.expiresAt);
    }

    return response;
  } catch (err) {
    console.error("[DocumentUpload] Unexpected error:", err);
    return NextResponse.json(
      { error: "Unable to upload document right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const ipLimit = await consumeRateLimit({
      key: `upload-delete:ip:${clientIp}`,
      maxRequests: DELETE_IP_LIMIT,
      windowMs: UPLOAD_IP_WINDOW_MS,
    });

    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please wait before trying again." },
        {
          status: 429,
          headers: {
            "Retry-After": String(ipLimit.retryAfterSeconds),
          },
        }
      );
    }

    const draft = readDraftFromRequest(request);
    if (!draft) {
      return NextResponse.json(
        { error: "Invalid or expired upload session." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const storagePath =
      typeof body?.storagePath === "string" ? body.storagePath.trim() : "";

    if (!storagePath || !isStoragePathOwnedByDraft(storagePath, draft.draftId)) {
      return NextResponse.json(
        { error: "You do not have permission to delete this document." },
        { status: 403 }
      );
    }

    const isReferenced = await isStoragePathReferencedByApplication(storagePath);
    if (isReferenced) {
      return NextResponse.json(
        { error: "Documents belonging to a submitted application cannot be deleted." },
        { status: 409 }
      );
    }

    const bucket = getApplicationsBucket();
    const supabaseAdmin = createSupabaseAdminClient();
    const { error: removeError } = await supabaseAdmin.storage
      .from(bucket)
      .remove([storagePath]);

    if (removeError) {
      console.error("[DocumentDelete] Supabase storage error:", removeError);
      return NextResponse.json(
        { error: "Unable to delete document from storage." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      deleted: true,
      storagePath,
    });
  } catch (err) {
    console.error("[DocumentDelete] Unexpected error:", err);
    return NextResponse.json(
      { error: "Unable to delete document right now." },
      { status: 500 }
    );
  }
}
