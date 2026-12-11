import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { requireApiAuth } from "@/lib/auth/session";
import {
  getCompanySettingsForOrg,
  updateCompanySettingsSection,
} from "@/lib/company-admin/settings";
import {
  SETTINGS_SECTIONS,
  type SettingsSectionKey,
} from "@/lib/validations/settings";

export async function GET() {
  try {
    const auth = await requireApiAuth(["COMPANY_ADMIN"]);
    if (!auth.ok) return auth.response;
    if (!auth.user.organizationId) {
      return NextResponse.json(
        { error: "Company organization context is missing." },
        { status: 403 }
      );
    }

    const data = await getCompanySettingsForOrg(auth.user.organizationId);
    return NextResponse.json({
      data,
      canEdit: auth.user.role === "COMPANY_ADMIN",
    });
  } catch (error) {
    console.error("[GET /api/company-admin/settings]", error);
    return NextResponse.json(
      { error: "Failed to load company settings." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireApiAuth(["COMPANY_ADMIN"]);
    if (!auth.ok) return auth.response;
    if (!auth.user.organizationId) {
      return NextResponse.json(
        { error: "Company organization context is missing." },
        { status: 403 }
      );
    }

    const body = (await req.json()) as {
      section?: unknown;
      data?: unknown;
    };

    if (
      typeof body?.section !== "string" ||
      !SETTINGS_SECTIONS.includes(body.section as SettingsSectionKey)
    ) {
      return NextResponse.json(
        { error: "Invalid settings section specified." },
        { status: 400 }
      );
    }

    const result = await updateCompanySettingsSection({
      actorUserId: auth.user.id,
      organizationId: auth.user.organizationId,
      section: body.section as SettingsSectionKey,
      payload: body.data ?? {},
      req,
    });

    return NextResponse.json({
      data: result.data,
      changedFields: result.changedFields,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      const firstIssue = error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue?.message ?? "Validation failed.",
          issues: error.issues,
        },
        { status: 400 }
      );
    }

    console.error("[PATCH /api/company-admin/settings]", error);
    return NextResponse.json(
      { error: "Failed to save company settings." },
      { status: 500 }
    );
  }
}
