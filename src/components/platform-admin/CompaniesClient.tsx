"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Eye,
  Building2,
  Store,
  Users,
  CheckCircle2,
  Ban,
  Loader2,
} from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  OrganizationStatusBadge,
  RoleBadge,
  UserStatusBadge,
} from "./StatusBadge";
import { TablePagination } from "./TablePagination";

export interface SerializedCompany {
  id: string;
  name: string;
  code: string;
  panVat: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  territory: string | null;
  status: string;
  createdAt: string;
  totalUsers: number;
  operationalSummary: {
    warehouses: number;
    products: number;
    retailerOrders: number;
    invoices: number;
  };
  admins: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    status: string;
  }[];
  distributors: {
    connectionId: string;
    distributorId: string;
    distributorName: string;
    distributorCode: string;
    connectionStatus: string;
    isSponsored: boolean;
  }[];
}

type StatusFilter = "ALL" | "ACTIVE" | "SUSPENDED" | "PENDING" | "INACTIVE";

export function CompaniesClient({
  initialCompanies,
}: {
  initialCompanies: SerializedCompany[];
}) {
  const router = useRouter();
  const [companies, setCompanies] =
    useState<SerializedCompany[]>(initialCompanies);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const selectedCompany = useMemo(
    () => companies.find((c) => c.id === selectedId) ?? null,
    [companies, selectedId]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return companies.filter((c) => {
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        (c.panVat && c.panVat.toLowerCase().includes(q)) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.city && c.city.toLowerCase().includes(q))
      );
    });
  }, [companies, statusFilter, searchQuery]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  async function handleStatusUpdate(
    companyId: string,
    nextStatus: "ACTIVE" | "SUSPENDED"
  ) {
    if (nextStatus === "SUSPENDED" && !reason.trim()) {
      setFeedback({
        type: "error",
        text: "A reason is required before suspending a company.",
      });
      return;
    }

    setUpdatingId(companyId);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/platform-admin/organizations/${companyId}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus, reason }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Failed to update company status.",
        });
        return;
      }

      setCompanies((prev) =>
        prev.map((c) => (c.id === companyId ? { ...c, status: data.status } : c))
      );
      setReason("");
      setFeedback({
        type: "success",
        text: `Company status updated to ${data.status}.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while updating company status.",
      });
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          Companies
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage registered principal companies, view linked distributors and administrators, and control tenant access.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["ALL", "ACTIVE", "SUSPENDED", "PENDING", "INACTIVE"] as StatusFilter[]).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  statusFilter === st
                    ? "bg-[#162B4C] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {st === "ALL" ? "All" : st}
              </button>
            )
          )}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search company, code, PAN/VAT, or city..."
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30 focus:border-[#22A2EA]"
          />
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-xs ${
            feedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No registered companies found.
          </div>
        ) : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">PAN/VAT</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Distributors</th>
                  <th className="px-4 py-3">Users</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginated.map((company) => (
                  <tr
                    key={company.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">
                        {company.name}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {company.code}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {company.panVat || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {company.city || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-700 font-medium">
                      {company.distributors.length}
                    </td>
                    <td className="px-4 py-3 text-slate-700 font-medium">
                      {company.totalUsers}
                    </td>
                    <td className="px-4 py-3">
                      <OrganizationStatusBadge status={company.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {new Date(company.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setFeedback(null);
                          setReason("");
                          setSelectedId(company.id);
                        }}
                        className="h-7 px-2.5 text-xs"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={page}
            pageSize={pageSize}
            totalItems={filtered.length}
            onPageChange={setPage}
          />
          </>
        )}
      </div>

      {/* Company Details Drawer */}
      <Sheet
        isOpen={Boolean(selectedCompany)}
        onClose={() => setSelectedId(null)}
        title={selectedCompany ? selectedCompany.name : "Company Details"}
        description={
          selectedCompany
            ? `Code: ${selectedCompany.code} · Registered ${new Date(
                selectedCompany.createdAt
              ).toLocaleDateString()}`
            : undefined
        }
        width="2xl"
      >
        {selectedCompany && (
          <div className="space-y-6 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-slate-500 font-medium">Status:</span>
                <OrganizationStatusBadge status={selectedCompany.status} />
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                {selectedCompany.id}
              </span>
            </div>

            {/* Registration Info */}
            <div className="rounded-lg border border-slate-200 p-4 bg-slate-50/50 space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <Building2 className="w-4 h-4 text-[#22A2EA]" />
                Registration & Contact Information
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
                <div>
                  <span className="text-slate-400">PAN/VAT: </span>
                  <span className="font-medium text-slate-800">
                    {selectedCompany.panVat || "N/A"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Email: </span>
                  <span>{selectedCompany.email || "N/A"}</span>
                </div>
                <div>
                  <span className="text-slate-400">Phone: </span>
                  <span>{selectedCompany.phone || "N/A"}</span>
                </div>
                <div>
                  <span className="text-slate-400">Location: </span>
                  <span>
                    {[
                      selectedCompany.address,
                      selectedCompany.city,
                      selectedCompany.territory,
                    ]
                      .filter(Boolean)
                      .join(", ") || "N/A"}
                  </span>
                </div>
              </div>
            </div>

            {/* Operational Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="text-[11px] text-slate-400">Warehouses</div>
                <div className="text-base font-bold text-slate-900 mt-0.5">
                  {selectedCompany.operationalSummary.warehouses}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="text-[11px] text-slate-400">Products</div>
                <div className="text-base font-bold text-slate-900 mt-0.5">
                  {selectedCompany.operationalSummary.products}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="text-[11px] text-slate-400">Retailer Orders</div>
                <div className="text-base font-bold text-slate-900 mt-0.5">
                  {selectedCompany.operationalSummary.retailerOrders}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="text-[11px] text-slate-400">Invoices</div>
                <div className="text-base font-bold text-slate-900 mt-0.5">
                  {selectedCompany.operationalSummary.invoices}
                </div>
              </div>
            </div>

            {/* Company Administrators */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <Users className="w-4 h-4 text-[#22A2EA]" />
                Company Administrators ({selectedCompany.admins.length})
              </div>
              {selectedCompany.admins.length === 0 ? (
                <p className="text-slate-500">No administrators assigned.</p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {selectedCompany.admins.map((admin) => (
                    <div
                      key={admin.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-medium text-slate-900">
                          {admin.firstName} {admin.lastName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {admin.email}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <RoleBadge role={admin.role} />
                        <UserStatusBadge status={admin.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Associated Distributors */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <Store className="w-4 h-4 text-[#22A2EA]" />
                Associated Distributors ({selectedCompany.distributors.length})
              </div>
              {selectedCompany.distributors.length === 0 ? (
                <p className="text-slate-500">
                  No distributors connected to this company yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {selectedCompany.distributors.map((d) => (
                    <div
                      key={d.connectionId}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-medium text-slate-900">
                          {d.distributorName}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {d.distributorCode}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {d.isSponsored && (
                          <Badge variant="info">Sponsored</Badge>
                        )}
                        <Badge
                          variant={
                            d.connectionStatus === "ACTIVE"
                              ? "success"
                              : d.connectionStatus === "PENDING"
                              ? "warning"
                              : "neutral"
                          }
                        >
                          {d.connectionStatus}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Status Action */}
            <div className="border-t border-slate-200 pt-4 space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Status Change Reason{" "}
                  {selectedCompany.status === "ACTIVE"
                    ? "(mandatory for suspension)"
                    : "(optional)"}
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Enter reason for suspension or reactivation..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30 focus:border-[#22A2EA]"
                />
              </div>

              <div className="flex justify-end gap-2">
                {selectedCompany.status === "ACTIVE" ? (
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={updatingId === selectedCompany.id}
                    onClick={() =>
                      handleStatusUpdate(selectedCompany.id, "SUSPENDED")
                    }
                  >
                    {updatingId === selectedCompany.id ? (
                      <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                    ) : (
                      <Ban className="w-3.5 h-3.5 mr-1" />
                    )}
                    Suspend Company
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    disabled={updatingId === selectedCompany.id}
                    onClick={() =>
                      handleStatusUpdate(selectedCompany.id, "ACTIVE")
                    }
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    {updatingId === selectedCompany.id ? (
                      <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                    )}
                    {selectedCompany.status === "SUSPENDED"
                      ? "Reactivate Company"
                      : "Activate Company"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
