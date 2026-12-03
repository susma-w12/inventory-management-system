import React from "react";
import { redirect } from "next/navigation";
import { Clock, AlertTriangle, CheckCircle2, Building2 } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { ApplicationResponseForm } from "@/components/auth/ApplicationResponseForm";
import { getAuthContext } from "@/lib/auth/session";
import { getDashboardPathForRole } from "@/lib/auth/roles";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function PendingApprovalPage({
  searchParams,
}: {
  searchParams: Promise<{ verified?: string }>;
}) {
  const ctx = await getAuthContext();
  const params = await searchParams;

  if (!ctx.authenticated || !ctx.supabaseUser) {
    redirect("/login");
  }

  if (ctx.reason === "OK" && ctx.user) {
    redirect(getDashboardPathForRole(ctx.user.role));
  }

  const email = ctx.supabaseUser.email?.toLowerCase() ?? "";
  const application = email
    ? await prisma.organizationApplication.findFirst({
        where: { applicantEmail: email },
        orderBy: { submittedAt: "desc" },
        select: {
          id: true,
          organizationName: true,
          panVat: true,
          status: true,
          rejectionReason: true,
          infoRequestedMessage: true,
          submittedAt: true,
        },
      })
    : null;

  const isRejected = application?.status === "REJECTED";
  const isInfoRequested = application?.status === "INFO_REQUESTED";
  const isUnderReview = application?.status === "UNDER_REVIEW";

  return (
    <AuthShell
      title="Application Status"
      subtitle="Account activation & Platform Admin review"
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-5">
        {params.verified === "1" && (
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#EAF8E5] border border-[#45C70A]/30 text-xs text-[#162B4C]">
            <CheckCircle2 className="w-4 h-4 text-[#45C70A] shrink-0 mt-0.5" />
            <span>Your email address has been verified.</span>
          </div>
        )}

        <div
          className={`flex items-start gap-3 p-4 rounded-xl border ${
            isRejected
              ? "bg-[#FEECE8] border-[#F42902]/30 text-[#991B1B]"
              : isInfoRequested
              ? "bg-amber-50 border-amber-300 text-amber-900"
              : "bg-[#E7F5FE] border-[#22A2EA]/30 text-[#162B4C]"
          }`}
        >
          {isRejected || isInfoRequested ? (
            <AlertTriangle
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                isRejected ? "text-[#F42902]" : "text-amber-600"
              }`}
            />
          ) : (
            <Clock className="w-5 h-5 text-[#22A2EA] shrink-0 mt-0.5" />
          )}
          <div className="space-y-1 text-xs">
            <p className="font-bold text-sm">
              {isRejected
                ? "Application Not Approved"
                : isInfoRequested
                ? "Additional Information Requested"
                : isUnderReview
                ? "Application Under Review"
                : "Pending Platform Admin Approval"}
            </p>
            <p className="leading-relaxed opacity-90">
              {isRejected
                ? application?.rejectionReason ||
                  "Your company registration was rejected."
                : isInfoRequested
                ? "Our Platform Admin team needs additional clarification or documents before approving your registration."
                : isUnderReview
                ? "A Platform Administrator is actively reviewing your company registration details and submitted documents."
                : "Your company registration is currently under review. Dashboard access is restricted until a Platform Administrator approves your organization."}
            </p>
          </div>
        </div>

        {isInfoRequested && application?.infoRequestedMessage && (
          <ApplicationResponseForm
            infoRequestedMessage={application.infoRequestedMessage}
          />
        )}

        {application && (
          <div className="rounded-xl border border-[#E2E5EF] bg-[#F8FAFC] p-4 space-y-2.5 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#162B4C] pb-2 border-b border-[#E2E5EF]">
              <Building2 className="w-4 h-4 text-[#22A2EA]" />
              <span>{application.organizationName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Application ID</span>
              <span className="font-mono font-semibold text-[#162B4C]">
                {application.id.slice(0, 8).toUpperCase()}
              </span>
            </div>
            {application.panVat && (
              <div className="flex justify-between">
                <span className="text-[#64748B]">PAN / VAT</span>
                <span className="font-mono font-semibold text-[#162B4C]">
                  {application.panVat}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#64748B]">Status</span>
              <span className="font-semibold text-[#162B4C]">
                {application.status}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Submitted</span>
              <span className="text-[#162B4C]">
                {application.submittedAt.toISOString().slice(0, 10)}
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <span className="text-[11px] text-[#64748B]">
            Signed in as <strong>{email}</strong>
          </span>
          <SignOutButton className="h-9 text-xs border-[#E2E5EF]" />
        </div>
      </div>
    </AuthShell>
  );
}
