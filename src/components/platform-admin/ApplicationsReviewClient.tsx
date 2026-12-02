"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Eye,
  Download,
  FileText,
  CheckCircle2,
  XCircle,
  Loader2,
  Building2,
  UserCheck,
  ExternalLink,
} from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/button";
import { ApplicationStatusBadge } from "./StatusBadge";

export interface ApplicationDocumentItem {
  label?: string;
  fileName?: string;
  storagePath?: string;
  contentType?: string;
  sizeBytes?: number;
}

export interface SerializedApplication {
  id: string;
  organizationName: string;
  panVat: string | null;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  city: string | null;
  address: string | null;
  territory: string | null;
  status: string;
  submittedAt: string;
  reviewedAt: string | null;
  reviewedByName: string | null;
  reviewNotes: string | null;
  rejectionReason: string | null;
  documentsJson: {
    documents?: ApplicationDocumentItem[];
    companyMetadata?: {
      companyEmail?: string;
      companyPhone?: string;
      currency?: string;
      timezone?: string;
    };
    adminAccount?: {
      firstName?: string;
      lastName?: string;
      email?: string;
      phone?: string;
      employeeCode?: string | null;
    };
  } | null;
}

type StatusFilter = "ALL" | "PENDING" | "APPROVED" | "REJECTED";

const PENDING_STATUSES = new Set(["SUBMITTED", "UNDER_REVIEW", "INFO_REQUESTED"]);
const APPROVED_STATUSES = new Set(["APPROVED", "ACTIVATED"]);

export function ApplicationsReviewClient({
  initialApplications,
}: {
  initialApplications: SerializedApplication[];
}) {
  const router = useRouter();
  const [applications, setApplications] =
    useState<SerializedApplication[]>(initialApplications);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [docLoadingPath, setDocLoadingPath] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    fileName: string;
    signedUrl: string;
    contentType: string | null;
  } | null>(null);

  const selectedApp = useMemo(
    () => applications.find((a) => a.id === selectedId) ?? null,
    [applications, selectedId]
  );

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const app of applications) {
      if (PENDING_STATUSES.has(app.status)) pending++;
      else if (APPROVED_STATUSES.has(app.status)) approved++;
      else if (app.status === "REJECTED") rejected++;
    }
    return {
      all: applications.length,
      pending,
      approved,
      rejected,
    };
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      if (statusFilter === "PENDING" && !PENDING_STATUSES.has(app.status)) {
        return false;
      }
      if (statusFilter === "APPROVED" && !APPROVED_STATUSES.has(app.status)) {
        return false;
      }
      if (statusFilter === "REJECTED" && app.status !== "REJECTED") {
        return false;
      }

      if (!q) return true;
      return (
        app.organizationName.toLowerCase().includes(q) ||
        (app.panVat && app.panVat.toLowerCase().includes(q)) ||
        app.applicantEmail.toLowerCase().includes(q) ||
        app.applicantName.toLowerCase().includes(q)
      );
    });
  }, [applications, statusFilter, searchQuery]);

  async function handleReview(id: string, action: "APPROVE" | "REJECT") {
    const notes = (notesById[id] || "").trim();
    if (action === "REJECT" && !notes) {
      setErrorMsg("A rejection reason is mandatory before rejecting an application.");
      return;
    }

    setSubmittingId(id);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch(`/api/platform-admin/applications/${id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, notes }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Action failed.");
        return;
      }

      const nowIso = new Date().toISOString();
      setApplications((prev) =>
        prev.map((app) =>
          app.id === id
            ? {
                ...app,
                status: data.status,
                reviewedAt: nowIso,
                reviewNotes: action === "APPROVE" ? notes || "Approved by Platform Admin." : app.reviewNotes,
                rejectionReason: action === "REJECT" ? notes : app.rejectionReason,
              }
            : app
        )
      );

      setSuccessMsg(
        action === "APPROVE"
          ? "Company application approved and tenant activated."
          : "Company application rejected and applicant notified."
      );
      router.refresh();
    } catch {
      setErrorMsg("Network error while processing review.");
    } finally {
      setSubmittingId(null);
    }
  }

  async function handleDocumentAction(
    appId: string,
    doc: ApplicationDocumentItem,
    mode: "preview" | "download"
  ) {
    if (!doc.storagePath) return;
    setDocLoadingPath(doc.storagePath);
    setErrorMsg(null);

    try {
      const params = new URLSearchParams({
        path: doc.storagePath,
        ...(mode === "download" ? { download: "1" } : {}),
      });
      const res = await fetch(
        `/api/platform-admin/applications/${appId}/documents?${params.toString()}`
      );
      const data = await res.json();
      if (!res.ok || !data.signedUrl) {
        setErrorMsg(data.error || "Unable to access document.");
        return;
      }

      if (mode === "download") {
        const a = document.createElement("a");
        a.href = data.signedUrl;
        a.download = data.fileName || doc.fileName || "document";
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        setPreviewDoc({
          fileName: data.fileName || doc.fileName || "Document",
          signedUrl: data.signedUrl,
          contentType: data.contentType || doc.contentType || null,
        });
      }
    } catch {
      setErrorMsg("Failed to fetch signed document link.");
    } finally {
      setDocLoadingPath(null);
    }
  }

  const filterTabs: { key: StatusFilter; label: string; count: number }[] = [
    { key: "ALL", label: "All", count: counts.all },
    { key: "PENDING", label: "Pending", count: counts.pending },
    { key: "APPROVED", label: "Approved", count: counts.approved },
    { key: "REJECTED", label: "Rejected", count: counts.rejected },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          Company Applications
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Inspect submitted documents, verify PAN/VAT credentials, and approve or reject company registrations.
        </p>
      </div>

      {/* Filters & Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                statusFilter === tab.key
                  ? "bg-[#162B4C] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}{" "}
              <span
                className={`ml-1 text-[11px] ${
                  statusFilter === tab.key ? "text-sky-200" : "text-slate-400"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search company, PAN/VAT, or email..."
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30 focus:border-[#22A2EA]"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">
          {successMsg}
        </div>
      )}

      {/* Applications Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        {filteredApplications.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No applications match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Company & PAN/VAT</th>
                  <th className="px-4 py-3">Applicant</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Documents</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredApplications.map((app) => {
                  const docCount = app.documentsJson?.documents?.length || 0;
                  return (
                    <tr
                      key={app.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">
                          {app.organizationName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          PAN/VAT: {app.panVat || "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">
                          {app.applicantName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {app.applicantEmail}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {app.city || "—"}
                        {app.territory ? ` · ${app.territory}` : ""}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {docCount} file{docCount === 1 ? "" : "s"}
                      </td>
                      <td className="px-4 py-3">
                        <ApplicationStatusBadge status={app.status} />
                      </td>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                        {new Date(app.submittedAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setErrorMsg(null);
                            setSuccessMsg(null);
                            setPreviewDoc(null);
                            setSelectedId(app.id);
                          }}
                          className="h-7 px-2.5 text-xs"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1" />
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail & Review Drawer */}
      <Sheet
        isOpen={Boolean(selectedApp)}
        onClose={() => {
          setSelectedId(null);
          setPreviewDoc(null);
        }}
        title={selectedApp ? selectedApp.organizationName : "Application"}
        description={
          selectedApp
            ? `Submitted on ${new Date(selectedApp.submittedAt).toLocaleString()}`
            : undefined
        }
        width="2xl"
      >
        {selectedApp && (
          <div className="space-y-6 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-slate-500 font-medium">Current Status:</span>
                <ApplicationStatusBadge status={selectedApp.status} />
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                ID: {selectedApp.id.slice(0, 8)}
              </span>
            </div>

            {/* Organization & Applicant Grids */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-lg border border-slate-200 p-4 space-y-2 bg-slate-50/50">
                <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                  <Building2 className="w-4 h-4 text-[#22A2EA]" />
                  Company Details
                </div>
                <dl className="space-y-1 text-slate-600">
                  <div>
                    <dt className="inline text-slate-400">Name: </dt>
                    <dd className="inline font-medium text-slate-800">
                      {selectedApp.organizationName}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-400">PAN/VAT: </dt>
                    <dd className="inline font-medium text-slate-800">
                      {selectedApp.panVat || "N/A"}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-400">Address: </dt>
                    <dd className="inline">
                      {[selectedApp.address, selectedApp.city, selectedApp.territory]
                        .filter(Boolean)
                        .join(", ") || "N/A"}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-400">Company Email: </dt>
                    <dd className="inline">
                      {selectedApp.documentsJson?.companyMetadata?.companyEmail ||
                        selectedApp.applicantEmail}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-400">Company Phone: </dt>
                    <dd className="inline">
                      {selectedApp.documentsJson?.companyMetadata?.companyPhone ||
                        selectedApp.applicantPhone}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-lg border border-slate-200 p-4 space-y-2 bg-slate-50/50">
                <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                  <UserCheck className="w-4 h-4 text-[#22A2EA]" />
                  Applicant & Primary Admin
                </div>
                <dl className="space-y-1 text-slate-600">
                  <div>
                    <dt className="inline text-slate-400">Applicant: </dt>
                    <dd className="inline font-medium text-slate-800">
                      {selectedApp.applicantName}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-400">Email: </dt>
                    <dd className="inline">{selectedApp.applicantEmail}</dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-400">Phone: </dt>
                    <dd className="inline">{selectedApp.applicantPhone}</dd>
                  </div>
                  {selectedApp.documentsJson?.adminAccount?.employeeCode && (
                    <div>
                      <dt className="inline text-slate-400">Employee Code: </dt>
                      <dd className="inline">
                        {selectedApp.documentsJson.adminAccount.employeeCode}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>

            {/* Documents */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Submitted Verification Documents
              </h3>
              {!selectedApp.documentsJson?.documents?.length ? (
                <div className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-slate-500">
                  No documents attached to this application.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {selectedApp.documentsJson.documents.map((doc, idx) => (
                    <div
                      key={doc.storagePath || idx}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-[#22A2EA] shrink-0" />
                        <div className="min-w-0">
                          <div className="font-medium text-slate-800 truncate">
                            {doc.label || doc.fileName || "Document"}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {doc.fileName}
                            {doc.sizeBytes
                              ? ` · ${Math.round(doc.sizeBytes / 1024)} KB`
                              : ""}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={docLoadingPath === doc.storagePath}
                          onClick={() =>
                            handleDocumentAction(selectedApp.id, doc, "preview")
                          }
                          className="h-7 px-2.5 text-xs"
                        >
                          {docLoadingPath === doc.storagePath ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <>
                              <Eye className="w-3 h-3 mr-1" />
                              Preview
                            </>
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={docLoadingPath === doc.storagePath}
                          onClick={() =>
                            handleDocumentAction(selectedApp.id, doc, "download")
                          }
                          className="h-7 px-2.5 text-xs"
                        >
                          <Download className="w-3 h-3 mr-1" />
                          Download
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Inline Signed Document Preview */}
              {previewDoc && (
                <div className="rounded-lg border border-slate-200 overflow-hidden bg-slate-50">
                  <div className="px-3.5 py-2 border-b border-slate-200 bg-white flex items-center justify-between">
                    <span className="font-medium text-slate-800 truncate">
                      Preview: {previewDoc.fileName}
                    </span>
                    <div className="flex items-center gap-3">
                      <a
                        href={previewDoc.signedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#22A2EA] hover:underline"
                      >
                        Open in tab <ExternalLink className="w-3 h-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(null)}
                        className="text-slate-400 hover:text-slate-700"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                  <div className="p-3 flex justify-center bg-slate-100 max-h-[420px] overflow-auto">
                    {previewDoc.contentType?.startsWith("image/") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={previewDoc.signedUrl}
                        alt={previewDoc.fileName}
                        className="max-h-[380px] object-contain rounded"
                      />
                    ) : (
                      <iframe
                        src={previewDoc.signedUrl}
                        title={previewDoc.fileName}
                        className="w-full h-[380px] bg-white rounded border border-slate-200"
                      />
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Review History */}
            {(selectedApp.reviewedAt ||
              selectedApp.reviewNotes ||
              selectedApp.rejectionReason) && (
              <div className="rounded-lg border border-slate-200 p-4 space-y-1.5 bg-slate-50">
                <div className="font-semibold text-slate-900">
                  Review History
                </div>
                {selectedApp.reviewedAt && (
                  <p className="text-slate-600">
                    Reviewed on{" "}
                    {new Date(selectedApp.reviewedAt).toLocaleString()}
                    {selectedApp.reviewedByName
                      ? ` by ${selectedApp.reviewedByName}`
                      : ""}
                  </p>
                )}
                {selectedApp.reviewNotes && (
                  <p className="text-slate-700">
                    <span className="font-medium">Approval Notes: </span>
                    {selectedApp.reviewNotes}
                  </p>
                )}
                {selectedApp.rejectionReason && (
                  <p className="text-red-700">
                    <span className="font-medium">Rejection Reason: </span>
                    {selectedApp.rejectionReason}
                  </p>
                )}
              </div>
            )}

            {/* Decision Form for Pending */}
            {PENDING_STATUSES.has(selectedApp.status) && (
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Review Notes / Mandatory Rejection Reason
                  </label>
                  <textarea
                    rows={3}
                    value={notesById[selectedApp.id] || ""}
                    onChange={(e) =>
                      setNotesById((prev) => ({
                        ...prev,
                        [selectedApp.id]: e.target.value,
                      }))
                    }
                    placeholder="Optional notes for approval, or mandatory reason for rejection..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30 focus:border-[#22A2EA]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={submittingId === selectedApp.id}
                    onClick={() => handleReview(selectedApp.id, "REJECT")}
                  >
                    {submittingId === selectedApp.id ? (
                      <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 mr-1" />
                    )}
                    Reject Application
                  </Button>

                  <Button
                    size="sm"
                    disabled={submittingId === selectedApp.id}
                    onClick={() => handleReview(selectedApp.id, "APPROVE")}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    {submittingId === selectedApp.id ? (
                      <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                    )}
                    Approve & Activate Company
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
}
