import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
} from "@/lib/validations/auth";
import { validateDocumentContent } from "@/lib/security/file-signature";
import { getApplicationsBucket } from "@/lib/security/application-storage";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { Prisma } from "@/generated/prisma/client";

interface StoredDocumentsJson {
  companyMetadata?: Record<string, unknown>;
  contactPerson?: Record<string, unknown>;
  adminAccount?: Record<string, unknown>;
  documents?: Array<Record<string, unknown>>;
  applicantResponses?: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "document";
}

export async function POST(request: NextRequest) {
  const uploadedPaths: string[] = [];
  const bucket = getApplicationsBucket();
  let storageClient: ReturnType<typeof createSupabaseAdminClient> | null = null;
  let dbUpdated = false;

  async function cleanupNewUploads(reason: string) {
    if (dbUpdated || uploadedPaths.length === 0 || !storageClient) {
      return;
    }

    try {
      const { error: removeError } = await storageClient.storage
        .from(bucket)
        .remove(uploadedPaths);

      if (removeError) {
        console.error(
          `[application-response] Failed to clean up orphaned uploads (${reason}):`,
          { bucket, paths: uploadedPaths, error: removeError }
        );
      }
    } catch (cleanupErr) {
      console.error(
        `[application-response] Unexpected error cleaning up orphaned uploads (${reason}):`,
        { bucket, paths: uploadedPaths, error: cleanupErr }
      );
    }
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user: supabaseUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !supabaseUser || !supabaseUser.email) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const email = supabaseUser.email.toLowerCase();
    const application = await prisma.organizationApplication.findFirst({
      where: {
        applicantEmail: { equals: email, mode: "insensitive" },
      },
      orderBy: { submittedAt: "desc" },
    });

    if (!application) {
      return NextResponse.json(
        { error: "No company application found for this account." },
        { status: 404 }
      );
    }

    if (application.status !== "INFO_REQUESTED") {
      return NextResponse.json(
        {
          error:
            "This application is not currently awaiting additional information.",
        },
        { status: 409 }
      );
    }

    const formData = await request.formData();
    const messageRaw = formData.get("message");
    const message = typeof messageRaw === "string" ? messageRaw.trim() : "";

    if (!message || message.length < 5) {
      return NextResponse.json(
        {
          error:
            "Please provide a clear response (at least 5 characters) explaining the requested information.",
        },
        { status: 400 }
      );
    }

    const rawFiles = formData
      .getAll("files")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    if (rawFiles.length > 3) {
      return NextResponse.json(
        { error: "You can attach up to 3 documents per response." },
        { status: 400 }
      );
    }

    const uploadedDocs: Array<Record<string, unknown>> = [];
    if (rawFiles.length > 0) {
      const validatedFiles: Array<{
        file: File;
        buffer: Buffer;
        detectedMimeType: string;
      }> = [];

      for (const file of rawFiles) {
        if (
          !ALLOWED_DOCUMENT_MIME_TYPES.includes(
            file.type as (typeof ALLOWED_DOCUMENT_MIME_TYPES)[number]
          )
        ) {
          return NextResponse.json(
            {
              error: `Unsupported file type for "${file.name}". Only PDF, JPEG, and PNG files are allowed.`,
            },
            { status: 400 }
          );
        }

        if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
          return NextResponse.json(
            {
              error: `"${file.name}" exceeds the maximum allowed size of 5MB.`,
            },
            { status: 400 }
          );
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        const validation = validateDocumentContent(buffer, file.type);
        if (!validation.valid) {
          return NextResponse.json(
            { error: `"${file.name}": ${validation.error}` },
            { status: 400 }
          );
        }

        validatedFiles.push({
          file,
          buffer,
          detectedMimeType: validation.detectedMimeType,
        });
      }

      const supabaseAdmin = createSupabaseAdminClient();
      storageClient = supabaseAdmin;

      for (const { file, buffer, detectedMimeType } of validatedFiles) {
        const storagePath = `responses/${application.id}/${Date.now()}-${sanitizeFilename(file.name)}`;
        const { error: uploadError } = await supabaseAdmin.storage
          .from(bucket)
          .upload(storagePath, buffer, {
            contentType: detectedMimeType,
            upsert: false,
          });

        if (uploadError) {
          await cleanupNewUploads("upload_error");
          return NextResponse.json(
            { error: `Failed to upload "${file.name}": ${uploadError.message}` },
            { status: 500 }
          );
        }

        uploadedPaths.push(storagePath);
        uploadedDocs.push({
          docType: "ADDITIONAL_INFO_DOCUMENT",
          label: "Additional Information Document",
          fileName: file.name,
          mimeType: detectedMimeType,
          contentType: detectedMimeType,
          sizeBytes: file.size,
          bucket,
          storagePath,
          uploadedAt: new Date().toISOString(),
        });
      }
    }

    const existingJson = (application.documentsJson ?? {}) as StoredDocumentsJson;
    const existingDocs = Array.isArray(existingJson.documents)
      ? existingJson.documents
      : [];
    const existingResponses = Array.isArray(existingJson.applicantResponses)
      ? existingJson.applicantResponses
      : [];

    const nextJson: StoredDocumentsJson = {
      ...existingJson,
      documents: [...existingDocs, ...uploadedDocs],
      applicantResponses: [
        ...existingResponses,
        {
          requestedPrompt: application.infoRequestedMessage || null,
          responseMessage: message,
          attachedFileNames: uploadedDocs.map((d) => d.fileName),
          respondedAt: new Date().toISOString(),
        },
      ],
    };

    await prisma.organizationApplication.update({
      where: { id: application.id },
      data: {
        status: "SUBMITTED",
        infoRequestedMessage: null,
        documentsJson: nextJson as Prisma.InputJsonValue,
      },
    });
    dbUpdated = true;

    await recordPlatformAuditLog({
      actorUserId: null,
      action: "APPLICATION_INFO_RESPONSE_SUBMITTED",
      entityType: "OrganizationApplication",
      entityId: application.id,
      metadata: {
        organizationName: application.organizationName,
        applicantEmail: application.applicantEmail,
        uploadedDocumentsCount: uploadedDocs.length,
      },
      req: request,
    });

    return NextResponse.json({
      success: true,
      status: "SUBMITTED",
      uploadedDocumentsCount: uploadedDocs.length,
    });
  } catch (err) {
    await cleanupNewUploads("request_error");
    console.error("[application-response] Error:", err);
    return NextResponse.json(
      { error: "Unable to submit your response. Please try again." },
      { status: 500 }
    );
  }
}
