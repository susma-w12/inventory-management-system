import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getApplicationsBucket } from "@/lib/security/application-storage";

interface StoredDocumentItem {
  label?: string;
  docType?: string;
  fileName?: string;
  storagePath?: string;
  contentType?: string;
  mimeType?: string;
  sizeBytes?: number;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["PLATFORM_ADMIN"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const application = await prisma.organizationApplication.findUnique({
    where: { id },
    select: { id: true, documentsJson: true },
  });

  if (!application) {
    return NextResponse.json(
      { error: "Application not found." },
      { status: 404 }
    );
  }

  const payload = (application.documentsJson ?? {}) as {
    documents?: StoredDocumentItem[];
  };
  const docs = Array.isArray(payload.documents) ? payload.documents : [];

  const requestedPath = request.nextUrl.searchParams.get("path");
  const isDownload = request.nextUrl.searchParams.get("download") === "1";

  const supabase = createSupabaseAdminClient();
  const bucket = getApplicationsBucket();

  if (requestedPath) {
    const matched = docs.find((d) => d.storagePath === requestedPath);
    if (!matched || !matched.storagePath) {
      return NextResponse.json(
        { error: "Document not found on this application." },
        { status: 404 }
      );
    }

    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(matched.storagePath, 300, {
        download: isDownload ? matched.fileName || true : false,
      });

    if (error || !data?.signedUrl) {
      return NextResponse.json(
        { error: error?.message || "Unable to generate signed document URL." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      signedUrl: data.signedUrl,
      expiresIn: 300,
      fileName: matched.fileName || "document",
      contentType: matched.contentType || matched.mimeType || null,
    });
  }

  const results = await Promise.all(
    docs
      .filter((d) => typeof d.storagePath === "string" && d.storagePath.length > 0)
      .map(async (doc) => {
        const { data } = await supabase.storage
          .from(bucket)
          .createSignedUrl(doc.storagePath!, 300);

        return {
          label: doc.label || doc.docType || "Document",
          fileName: doc.fileName || "document",
          storagePath: doc.storagePath!,
          contentType: doc.contentType || doc.mimeType || null,
          sizeBytes: doc.sizeBytes || null,
          signedUrl: data?.signedUrl || null,
        };
      })
  );

  return NextResponse.json({ documents: results, expiresIn: 300 });
}
