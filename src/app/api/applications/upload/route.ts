import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
} from "@/lib/validations/auth";

const VALID_DOC_TYPES = [
  "REGISTRATION_CERT",
  "PAN_VAT_CERT",
  "TAX_CLEARANCE",
] as const;

export async function POST(request: Request) {
  try {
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

    const bucket =
      process.env.SUPABASE_APPLICATIONS_BUCKET || "company-applications";
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `company-registrations/${Date.now()}-${crypto.randomUUID()}-${safeName}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const supabaseAdmin = createSupabaseAdminClient();
    const { error: uploadError } = await supabaseAdmin.storage
      .from(bucket)
      .upload(storagePath, buffer, {
        contentType: file.type,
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

    return NextResponse.json({
      docType,
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      bucket,
      storagePath,
      uploadedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[DocumentUpload] Unexpected error:", err);
    return NextResponse.json(
      { error: "Unable to upload document right now." },
      { status: 500 }
    );
  }
}
