import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notifyPlatformAdmins } from "@/lib/notifications";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  sendCompanyApplicationReceivedEmail,
  sendPlatformAdminNewApplicationAlert,
} from "@/lib/email/resend";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
  isValidEmail,
  isValidNepalPhone,
  isValidPanVat,
  validatePasswordStrength,
  type UploadedDocumentMeta,
} from "@/lib/validations/auth";
import {
  clearDraftCookie,
  isStoragePathOwnedByDraft,
  readDraftFromRequest,
} from "@/lib/security/upload-draft";
import {
  getApplicationsBucket,
  isStoragePathReferencedByApplication,
  verifyStorageObjectExists,
} from "@/lib/security/application-storage";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const organizationName = String(body?.organizationName ?? "").trim();
    const panVat = String(body?.panVat ?? "").trim();
    const registrationNumber = String(body?.registrationNumber ?? "").trim();
    const address = String(body?.address ?? "").trim();
    const city = String(body?.city ?? "").trim();
    const territory = String(body?.territory ?? "").trim();
    const companyPhone = String(body?.companyPhone ?? "").trim();
    const companyEmail = String(body?.companyEmail ?? "").trim().toLowerCase();

    const adminFirstName = String(body?.adminFirstName ?? "").trim();
    const adminLastName = String(body?.adminLastName ?? "").trim();
    const adminEmail = String(body?.adminEmail ?? "").trim().toLowerCase();
    const adminPhone = String(body?.adminPhone ?? "").trim();
    const password = String(body?.password ?? "");

    const contactPersonName = String(body?.contactPersonName ?? "").trim();
    const contactPersonPhone = String(body?.contactPersonPhone ?? "").trim();
    const contactPersonEmail = String(body?.contactPersonEmail ?? "")
      .trim()
      .toLowerCase();

    const documents: UploadedDocumentMeta[] = Array.isArray(body?.documents)
      ? body.documents
      : [];

    // Validate required fields
    if (!organizationName || organizationName.length < 2) {
      return NextResponse.json(
        { error: "Company legal name is required." },
        { status: 400 }
      );
    }

    if (!isValidPanVat(panVat)) {
      return NextResponse.json(
        { error: "PAN / VAT number must be a valid 9-digit number." },
        { status: 400 }
      );
    }

    if (!registrationNumber) {
      return NextResponse.json(
        { error: "Company registration number is required." },
        { status: 400 }
      );
    }

    if (!address || !city || !territory) {
      return NextResponse.json(
        { error: "Complete registered address, city, and province/territory are required." },
        { status: 400 }
      );
    }

    if (!isValidNepalPhone(companyPhone) || !isValidEmail(companyEmail)) {
      return NextResponse.json(
        { error: "Valid official company phone and email are required." },
        { status: 400 }
      );
    }

    if (!adminFirstName || !adminLastName) {
      return NextResponse.json(
        { error: "First Company Admin's first and last name are required." },
        { status: 400 }
      );
    }

    if (!isValidEmail(adminEmail)) {
      return NextResponse.json(
        { error: "A valid Company Admin work email is required." },
        { status: 400 }
      );
    }

    if (!isValidNepalPhone(adminPhone)) {
      return NextResponse.json(
        { error: "A valid Company Admin phone number is required." },
        { status: 400 }
      );
    }

    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const validDocTypes = ["REGISTRATION_CERT", "PAN_VAT_CERT", "TAX_CLEARANCE"];
    for (const doc of documents) {
      if (
        !doc ||
        typeof doc.docType !== "string" ||
        !validDocTypes.includes(doc.docType) ||
        typeof doc.fileName !== "string" ||
        !doc.fileName.trim() ||
        typeof doc.storagePath !== "string" ||
        !doc.storagePath.trim() ||
        typeof doc.mimeType !== "string" ||
        !ALLOWED_DOCUMENT_MIME_TYPES.includes(
          doc.mimeType as (typeof ALLOWED_DOCUMENT_MIME_TYPES)[number]
        ) ||
        typeof doc.sizeBytes !== "number" ||
        doc.sizeBytes <= 0 ||
        doc.sizeBytes > MAX_DOCUMENT_SIZE_BYTES
      ) {
        return NextResponse.json(
          {
            error:
              "Each uploaded document must be a valid PDF, JPG, or PNG file under 5 MB.",
          },
          { status: 400 }
        );
      }
    }

    const hasRegCert = documents.some((d) => d.docType === "REGISTRATION_CERT");
    const hasPanCert = documents.some((d) => d.docType === "PAN_VAT_CERT");
    if (!hasRegCert || !hasPanCert) {
      return NextResponse.json(
        {
          error:
            "Both Company Registration Certificate and PAN/VAT Certificate must be uploaded.",
        },
        { status: 400 }
      );
    }

    const draft = readDraftFromRequest(request);
    if (!draft) {
      return NextResponse.json(
        {
          error:
            "Your document upload session is missing or expired. Please re-upload your documents and try again.",
        },
        { status: 401 }
      );
    }

    const expectedBucket = getApplicationsBucket();
    const seenStoragePaths = new Set<string>();
    for (const doc of documents) {
      const normalizedPath = doc.storagePath.trim();
      if (seenStoragePaths.has(normalizedPath)) {
        return NextResponse.json(
          { error: "Duplicate document references are not allowed." },
          { status: 400 }
        );
      }
      seenStoragePaths.add(normalizedPath);

      if (doc.bucket && doc.bucket !== expectedBucket) {
        return NextResponse.json(
          { error: "Invalid document storage bucket." },
          { status: 400 }
        );
      }

      if (!isStoragePathOwnedByDraft(normalizedPath, draft.draftId)) {
        return NextResponse.json(
          {
            error:
              "One or more uploaded documents do not belong to your current registration session.",
          },
          { status: 403 }
        );
      }
    }

    const verificationResults = await Promise.all(
      documents.map(async (doc) => {
        const storagePath = doc.storagePath.trim();
        const [alreadyReferenced, storageCheck] = await Promise.all([
          isStoragePathReferencedByApplication(storagePath),
          verifyStorageObjectExists(expectedBucket, storagePath),
        ]);
        return { storagePath, alreadyReferenced, storageCheck };
      })
    );

    if (verificationResults.some((item) => item.alreadyReferenced)) {
      return NextResponse.json(
        {
          error:
            "One or more uploaded documents are already attached to another application.",
        },
        { status: 409 }
      );
    }

    if (verificationResults.some((item) => !item.storageCheck.exists)) {
      return NextResponse.json(
        {
          error:
            "One or more uploaded documents could not be verified in storage. Please re-upload them.",
        },
        { status: 400 }
      );
    }

    // Check existing Prisma records to prevent duplicates
    const [existingUser, existingOrgByPan, existingPendingApp] =
      await Promise.all([
        prisma.user.findUnique({ where: { email: adminEmail } }),
        prisma.organization.findFirst({ where: { panVat } }),
        prisma.organizationApplication.findFirst({
          where: {
            OR: [{ applicantEmail: adminEmail }, { panVat }],
            status: { in: ["SUBMITTED", "UNDER_REVIEW", "INFO_REQUESTED", "APPROVED"] },
          },
        }),
      ]);

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this Company Admin email already exists." },
        { status: 409 }
      );
    }

    if (existingOrgByPan) {
      return NextResponse.json(
        { error: "A company with this PAN/VAT number is already registered." },
        { status: 409 }
      );
    }

    if (existingPendingApp) {
      return NextResponse.json(
        {
          error:
            "A pending registration application already exists for this email or PAN/VAT number.",
        },
        { status: 409 }
      );
    }

    const origin =
      process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;

    // Create Supabase Auth user (auto-confirmed; dashboard access remains gated on Platform Admin approval)
    const supabaseAdmin = createSupabaseAdminClient();
    const { data: authData, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email: adminEmail,
        password,
        email_confirm: true,
        user_metadata: {
          firstName: adminFirstName,
          lastName: adminLastName,
          role: "COMPANY_ADMIN",
          pendingCompanyApplication: true,
        },
      });

    if (authError || !authData?.user) {
      const msg = authError?.message || "Failed to provision authentication account.";
      const isDuplicate = msg.toLowerCase().includes("already");
      return NextResponse.json(
        {
          error: isDuplicate
            ? "An authentication account with this email already exists."
            : msg,
        },
        { status: isDuplicate ? 409 : 500 }
      );
    }

    const applicantName = `${adminFirstName} ${adminLastName}`.trim();

    // Persist OrganizationApplication in Prisma (Organization & User are only created on Platform Admin approval)
    let application;
    try {
      application = await prisma.organizationApplication.create({
        data: {
          applicationType: "COMPANY_REGISTRATION",
          status: "SUBMITTED",
          applicantName,
          applicantEmail: adminEmail,
          applicantPhone: adminPhone,
          organizationName,
          panVat,
          address,
          city,
          territory,
          documentsJson: {
            companyMetadata: {
              registrationNumber,
              companyPhone,
              companyEmail,
              currency: "NPR",
              timezone: "Asia/Kathmandu",
            },
            contactPerson: {
              name: contactPersonName || applicantName,
              phone: contactPersonPhone || adminPhone,
              email: contactPersonEmail || adminEmail,
            },
            adminAccount: {
              supabaseUserId: authData.user.id,
              firstName: adminFirstName,
              lastName: adminLastName,
              email: adminEmail,
              phone: adminPhone,
              employeeCode: null,
            },
            documents: documents.map((d) => ({
              docType: d.docType,
              fileName: d.fileName,
              mimeType: d.mimeType,
              sizeBytes: d.sizeBytes,
              bucket: expectedBucket,
              storagePath: d.storagePath.trim(),
              uploadedAt: d.uploadedAt,
            })),
          },
        },
      });
    } catch (dbErr) {
      // Roll back the newly created Supabase Auth user if DB insert fails
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
      throw dbErr;
    }

    await notifyPlatformAdmins({
      type: "APPLICATION_STATUS",
      title: "New company application",
      message: `${organizationName} applied for a company account. Review the documents to approve or reject.`,
      entityType: "OrganizationApplication",
      entityId: application.id,
    });

    // Send transactional emails via Resend (non-blocking)
    await Promise.allSettled([
      sendCompanyApplicationReceivedEmail({
        to: adminEmail,
        applicantName,
        companyName: organizationName,
        panVat,
        applicationId: application.id,
      }),
      sendPlatformAdminNewApplicationAlert({
        companyName: organizationName,
        applicantName,
        applicantEmail: adminEmail,
        panVat,
        applicationId: application.id,
        reviewUrl: `${origin}/platform-admin`,
      }),
    ]);

    const response = NextResponse.json(
      {
        success: true,
        applicationId: application.id,
        status: application.status,
      },
      { status: 201 }
    );
    clearDraftCookie(response);
    return response;
  } catch (err) {
    console.error("[RegisterCompany] Error:", err);
    return NextResponse.json(
      { error: "Unable to submit company registration application." },
      { status: 500 }
    );
  }
}
