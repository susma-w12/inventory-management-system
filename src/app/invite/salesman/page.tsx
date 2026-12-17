import React from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { getSalesmanInvitationPreview } from "@/lib/auth/salesman-onboarding";
import { AcceptSalesmanInviteForm } from "@/components/auth/AcceptSalesmanInviteForm";
import { AuthBackground } from "@/components/auth/AuthBackground";

interface InviteSalesmanPageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function InviteSalesmanPage({
  searchParams,
}: InviteSalesmanPageProps) {
  const params = await searchParams;
  const token = typeof params?.token === "string" ? params.token : "";
  const previewResult = await getSalesmanInvitationPreview(token);

  return (
    <AuthBackground className="flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white/95 backdrop-blur-sm rounded-2xl border border-slate-200/80 shadow-md p-6 sm:p-7 space-y-5">
        <div className="text-center space-y-1">
          <h1 className="font-[family-name:var(--font-brand)] text-2xl tracking-wide text-[#EA580C]">
            INSTOCK
          </h1>
          <p className="text-xs text-slate-500">
            Field Salesman Account Onboarding
          </p>
        </div>

        {previewResult.ok ? (
          <AcceptSalesmanInviteForm
            token={token}
            preview={previewResult.data}
          />
        ) : (
          <div className="space-y-4 text-center py-2">
            <div
              className={`mx-auto w-11 h-11 rounded-full flex items-center justify-center border ${
                previewResult.reason === "ACCEPTED"
                  ? "bg-emerald-50 border-emerald-200"
                  : "bg-amber-50 border-amber-200"
              }`}
            >
              {previewResult.reason === "ACCEPTED" ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              )}
            </div>

            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-slate-900">
                {previewResult.reason === "ACCEPTED"
                  ? "Invitation Already Accepted"
                  : previewResult.reason === "EXPIRED"
                    ? "Invitation Expired"
                    : previewResult.reason === "REVOKED"
                      ? "Invitation Revoked"
                      : "Invalid Invitation Link"}
              </h2>
              <p className="text-xs text-slate-600">{previewResult.error}</p>
            </div>

            <Link
              href="/login"
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#162B4C] hover:bg-[#0F1D33] transition-colors"
            >
              Go to Sign In
            </Link>
          </div>
        )}
      </div>
    </AuthBackground>
  );
}
