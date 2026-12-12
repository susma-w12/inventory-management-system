import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { requireApiAuth } from "@/lib/auth/session";
import {
  COMPANY_SETTINGS_CACHE_TAG,
  createSignedLogoUrl,
} from "@/lib/company-admin/settings";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { prisma } from "@/lib/prisma";
import { getApplicationsBucket } from "@/lib/security/application-storage";
import { detectDocumentMimeType } from "@/lib/security/file-signature";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_LOGO_TYPES = ["image/png", "image/jpeg"] as const;

export async function POST(req: NextRequest) {
  try {
    const auth = await requireApiAuth(["COMPANY_ADMIN"]);
    if (!auth.ok) return auth.response;
    if (!auth.user.organizationId) {
      return NextResponse.json(
        { error: "Company organization context is missing." },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select a PNG or JPG logo image to upload." },
        { status: 400 }
      );
    }

    if (
      !ALLOWED_LOGO_TYPES.includes(
        file.type as (typeof ALLOWED_LOGO_TYPES)[number]
      )
    ) {
      return NextResponse.json(
        { error: "Only PNG and JPG images are supported for company logos." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_LOGO_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Logo file size must be between 1 byte and 2 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detectedType = detectDocumentMimeType(buffer);
    if (
      !detectedType ||
      (detectedType !== "image/png" && detectedType !== "image/jpeg") ||
      detectedType !== file.type
    ) {
      return NextResponse.json(
        { error: "File content does not match a valid PNG or JPG image." },
        { status: 400 }
      );
    }

    const org = await prisma.organization.findUnique({
      where: { id: auth.user.organizationId },
      select: { logoStoragePath: true },
    });

    if (!org) {
      return NextResponse.json(
        { error: "Organization not found." },
        { status: 404 }
      );
    }

    const ext = detectedType === "image/png" ? "png" : "jpg";
    const bucket = getApplicationsBucket();
    const storagePath = `company-logos/${auth.user.organizationId}/logo-${Date.now()}.${ext}`;

    const supabase = createSupabaseAdminClient();
    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(storagePath, buffer, {
        contentType: detectedType,
        upsert: false,
      });

    if (uploadError) {
      console.error("[POST /api/company-admin/settings/logo]", uploadError);
      return NextResponse.json(
        { error: `Failed to upload logo: ${uploadError.message}` },
        { status: 500 }
      );
    }

    await prisma.organization.update({
      where: { id: auth.user.organizationId },
      data: { logoStoragePath: storagePath },
    });
    revalidateTag(COMPANY_SETTINGS_CACHE_TAG, "max");

    if (org.logoStoragePath) {
      await supabase.storage
        .from(bucket)
        .remove([org.logoStoragePath])
        .catch(() => {});
    }

    await recordPlatformAuditLog({
      actorUserId: auth.user.id,
      organizationId: auth.user.organizationId,
      action: "COMPANY_LOGO_UPDATED",
      entityType: "ORGANIZATION",
      entityId: auth.user.organizationId,
      metadata: {
        oldValues: { logoStoragePath: org.logoStoragePath ?? null },
        newValues: { logoStoragePath: storagePath },
        updatedAt: new Date().toISOString(),
      },
      req,
    });

    const logoUrl = await createSignedLogoUrl(storagePath);

    return NextResponse.json({
      logoStoragePath: storagePath,
      logoUrl,
    });
  } catch (error) {
    console.error("[POST /api/company-admin/settings/logo]", error);
    return NextResponse.json(
      { error: "Failed to upload company logo." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireApiAuth(["COMPANY_ADMIN"]);
    if (!auth.ok) return auth.response;
    if (!auth.user.organizationId) {
      return NextResponse.json(
        { error: "Company organization context is missing." },
        { status: 403 }
      );
    }

    const org = await prisma.organization.findUnique({
      where: { id: auth.user.organizationId },
      select: { logoStoragePath: true },
    });

    if (!org) {
      return NextResponse.json(
        { error: "Organization not found." },
        { status: 404 }
      );
    }

    if (org.logoStoragePath) {
      const supabase = createSupabaseAdminClient();
      const bucket = getApplicationsBucket();
      await supabase.storage
        .from(bucket)
        .remove([org.logoStoragePath])
        .catch(() => {});
    }

    await prisma.organization.update({
      where: { id: auth.user.organizationId },
      data: { logoStoragePath: null },
    });
    revalidateTag(COMPANY_SETTINGS_CACHE_TAG, "max");

    await recordPlatformAuditLog({
      actorUserId: auth.user.id,
      organizationId: auth.user.organizationId,
      action: "COMPANY_LOGO_REMOVED",
      entityType: "ORGANIZATION",
      entityId: auth.user.organizationId,
      metadata: {
        oldValues: { logoStoragePath: org.logoStoragePath ?? null },
        newValues: { logoStoragePath: null },
        updatedAt: new Date().toISOString(),
      },
      req,
    });

    return NextResponse.json({
      logoStoragePath: null,
      logoUrl: null,
    });
  } catch (error) {
    console.error("[DELETE /api/company-admin/settings/logo]", error);
    return NextResponse.json(
      { error: "Failed to remove company logo." },
      { status: 500 }
    );
  }
}
