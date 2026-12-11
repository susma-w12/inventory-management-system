import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { createSignedLogoUrl } from "@/lib/company-admin/settings";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if (!auth.ok) return auth.response;

    if (!auth.user.organizationId) {
      return NextResponse.json(
        { error: "Organization context is missing." },
        { status: 404 }
      );
    }

    const org = await prisma.organization.findUnique({
      where: { id: auth.user.organizationId },
      select: { logoStoragePath: true },
    });

    if (!org?.logoStoragePath) {
      return NextResponse.json(
        { error: "Organization logo not found." },
        { status: 404 }
      );
    }

    const signedUrl = await createSignedLogoUrl(org.logoStoragePath);
    if (!signedUrl) {
      return NextResponse.json(
        { error: "Unable to load organization logo." },
        { status: 404 }
      );
    }

    return NextResponse.redirect(signedUrl, {
      status: 307,
      headers: {
        "Cache-Control": "private, max-age=3000",
      },
    });
  } catch (error) {
    console.error("[GET /api/organization/logo]", error);
    return NextResponse.json(
      { error: "Failed to load organization logo." },
      { status: 500 }
    );
  }
}
