"use client";

import React, { useState } from "react";
import {
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ApplicationItem {
  id: string;
  status: string;
  organizationName: string;
  panVat: string | null;
  address: string | null;
  city: string | null;
  territory: string | null;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  documentsJson: unknown;
  rejectionReason: string | null;
  submittedAt: string;
}

export function ApplicationsReviewClient({
  initialApplications,
}: {
  initialApplications: ApplicationItem[];
}) {
  const [applications, setApplications] =
    useState<ApplicationItem[]>(initialApplications);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleReview = async (id: string, action: "APPROVE" | "REJECT") => {
    setProcessingId(id);
    setError(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/platform-admin/applications/${id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          notes: rejectReason[id] || "",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to review application.");
        return;
      }

      setApplications((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: data.status } : item
        )
      );
      setFeedback(
        action === "APPROVE"
          ? "Company approved and activated. Notification email sent."
          : "Application rejected and applicant notified."
      );
    } catch {
      setError("Network error while processing review.");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FCFBFD] border border-[#E2E5EF] rounded-xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-[#162B4C]">
            Company Registration Applications
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Verify legal registration, PAN/VAT, and compliance documents before activating new principal tenants.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-[#E7F5FE] text-[#162B4C] font-semibold">
            Pending:{" "}
            {
              applications.filter((a) =>
                ["SUBMITTED", "UNDER_REVIEW", "INFO_REQUESTED"].includes(a.status)
              ).length
            }
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-[#EAF8E5] text-[#162B4C] font-semibold">
            Activated: {applications.filter((a) => a.status === "ACTIVATED").length}
          </span>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-[#EAF8E5] border border-[#45C70A]/30 text-xs text-[#162B4C] font-medium">
          {feedback}
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-[#FEECE8] border border-[#F42902]/30 text-xs text-[#991B1B] font-medium">
          {error}
        </div>
      )}

      {applications.length === 0 ? (
        <div className="bg-[#FCFBFD] border border-[#E2E5EF] rounded-xl p-10 text-center text-xs text-[#64748B]">
          No company registration applications have been submitted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const payload = (app.documentsJson ?? {}) as {
              companyMetadata?: {
                registrationNumber?: string;
              };
              documents?: Array<{
                docType: string;
                fileName: string;
                sizeBytes: number;
                storagePath?: string;
              }>;
            };
            const isPending = [
              "SUBMITTED",
              "UNDER_REVIEW",
              "INFO_REQUESTED",
            ].includes(app.status);
            const isBusy = processingId === app.id;

            return (
              <div
                key={app.id}
                className="bg-[#FCFBFD] border border-[#E2E5EF] rounded-xl p-5 shadow-sm space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#E7F5FE] text-[#22A2EA] flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-[#162B4C]">
                        {app.organizationName}
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        PAN/VAT:{" "}
                        <span className="font-mono font-semibold text-[#162B4C]">
                          {app.panVat || "N/A"}
                        </span>{" "}
                        &bull; Reg No:{" "}
                        <span className="font-mono">
                          {payload.companyMetadata?.registrationNumber || "N/A"}
                        </span>
                      </p>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {app.address}, {app.city} ({app.territory})
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      app.status === "ACTIVATED"
                        ? "bg-[#EAF8E5] text-[#166534]"
                        : app.status === "REJECTED"
                        ? "bg-[#FEECE8] text-[#991B1B]"
                        : "bg-[#E7F5FE] text-[#162B4C]"
                    }`}
                  >
                    {app.status === "ACTIVATED" ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#45C70A]" />
                    ) : app.status === "REJECTED" ? (
                      <XCircle className="w-3.5 h-3.5 text-[#F42902]" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-[#22A2EA]" />
                    )}
                    {app.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#F8FAFC] p-3.5 rounded-lg border border-[#E2E5EF]">
                  <div>
                    <span className="text-[#64748B]">First Company Admin:</span>{" "}
                    <span className="font-semibold text-[#162B4C]">
                      {app.applicantName}
                    </span>
                    <div className="text-[#64748B] mt-0.5">
                      {app.applicantEmail} &bull; {app.applicantPhone}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#64748B]">Uploaded Documents:</span>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {(payload.documents ?? []).map((doc, idx) => (
                        <span
                          key={doc.storagePath || `${doc.docType}-${idx}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#E2E5EF] text-[11px] text-[#162B4C]"
                        >
                          <FileText className="w-3 h-3 text-[#22A2EA]" />
                          {doc.docType}: {doc.fileName}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {isPending && (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                    <Input
                      value={rejectReason[app.id] ?? ""}
                      onChange={(e) =>
                        setRejectReason((prev) => ({
                          ...prev,
                          [app.id]: e.target.value,
                        }))
                      }
                      placeholder="Optional review notes or rejection reason..."
                      className="h-9 flex-1 border-[#E2E5EF]"
                    />
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => handleReview(app.id, "REJECT")}
                        className="h-9 text-xs border-[#F42902]/40 text-[#F42902] hover:bg-[#FEECE8]"
                      >
                        Reject
                      </Button>
                      <Button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleReview(app.id, "APPROVE")}
                        className="h-9 text-xs bg-[#162B4C] hover:bg-[#1e3a66] text-white"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          "Approve & Activate"
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
