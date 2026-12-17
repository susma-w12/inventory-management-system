"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Eye,
  Store,
  Building2,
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

export interface SerializedDistributor {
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
  parentCompanies: {
    connectionId: string;
    companyId: string;
    companyName: string;
    companyCode: string;
    connectionStatus: string;
    isSponsored: boolean;
  }[];
  users: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    status: string;
  }[];
}

export function DistributorsClient({
  initialDistributors,
  companyOptions,
}: {
  initialDistributors: SerializedDistributor[];
  companyOptions: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [distributors, setDistributors] =
    useState<SerializedDistributor[]>(initialDistributors);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [companyFilter, setCompanyFilter] = useState("ALL");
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

  const selectedDistributor = useMemo(
    () => distributors.find((d) => d.id === selectedId) ?? null,
    [distributors, selectedId]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return distributors.filter((d) => {
      if (statusFilter !== "ALL" && d.status !== statusFilter) return false;
      if (
        companyFilter !== "ALL" &&
        !d.parentCompanies.some((c) => c.companyId === companyFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        (d.city && d.city.toLowerCase().includes(q)) ||
        d.parentCompanies.some((c) => c.companyName.toLowerCase().includes(q))
      );
    });
  }, [distributors, statusFilter, companyFilter, searchQuery]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  async function handleStatusUpdate(
    distributorId: string,
    nextStatus: "ACTIVE" | "SUSPENDED"
  ) {
    if (nextStatus === "SUSPENDED" && !reason.trim()) {
      setFeedback({
        type: "error",
        text: "A reason is required before suspending a distributor.",
      });
      return;
    }

    setUpdatingId(distributorId);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/platform-admin/organizations/${distributorId}/status`,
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
          text: data.error || "Failed to update distributor status.",
        });
        return;
      }

      setDistributors((prev) =>
        prev.map((d) =>
          d.id === distributorId ? { ...d, status: data.status } : d
        )
      );
      setReason("");
      setFeedback({
        type: "success",
        text: `Distributor status updated to ${data.status}.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while updating distributor status.",
      });
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          Distributors
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          View all distributor organizations across INSTOCK, their parent company connections, and status.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={companyFilter}
            onChange={(e) => {
              setCompanyFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by associated company"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30"
          >
            <option value="ALL">All Associated Companies</option>
            {companyOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by distributor status"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="SUSPENDED">SUSPENDED</option>
            <option value="PENDING">PENDING</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search distributor, code, city, or company..."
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
            No distributors match your current filter.
          </div>
        ) : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Distributor</th>
                  <th className="px-4 py-3">Parent Company</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Users</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginated.map((dist) => (
                  <tr
                    key={dist.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">
                        {dist.name}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {dist.code}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {dist.parentCompanies.length === 0 ? (
                        <span className="text-slate-400">Unlinked</span>
                      ) : (
                        <div className="space-y-0.5">
                          {dist.parentCompanies.map((c) => (
                            <div key={c.connectionId} className="font-medium">
                              {c.companyName}
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {dist.city || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-700 font-medium">
                      {dist.users.length}
                    </td>
                    <td className="px-4 py-3">
                      <OrganizationStatusBadge status={dist.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {new Date(dist.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setFeedback(null);
                          setReason("");
                          setSelectedId(dist.id);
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

      {/* Details Sheet */}
      <Sheet
        isOpen={Boolean(selectedDistributor)}
        onClose={() => setSelectedId(null)}
        title={
          selectedDistributor ? selectedDistributor.name : "Distributor Details"
        }
        description={
          selectedDistributor
            ? `Code: ${selectedDistributor.code} · Created ${new Date(
                selectedDistributor.createdAt
              ).toLocaleDateString()}`
            : undefined
        }
        width="2xl"
      >
        {selectedDistributor && (
          <div className="space-y-6 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-slate-500 font-medium">Status:</span>
                <OrganizationStatusBadge status={selectedDistributor.status} />
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                {selectedDistributor.id}
              </span>
            </div>

            {/* Info */}
            <div className="rounded-lg border border-slate-200 p-4 bg-slate-50/50 space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <Store className="w-4 h-4 text-[#22A2EA]" />
                Distributor Profile
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
                <div>
                  <span className="text-slate-400">PAN/VAT: </span>
                  <span>{selectedDistributor.panVat || "N/A"}</span>
                </div>
                <div>
                  <span className="text-slate-400">Email: </span>
                  <span>{selectedDistributor.email || "N/A"}</span>
                </div>
                <div>
                  <span className="text-slate-400">Phone: </span>
                  <span>{selectedDistributor.phone || "N/A"}</span>
                </div>
                <div>
                  <span className="text-slate-400">Location: </span>
                  <span>
                    {[
                      selectedDistributor.address,
                      selectedDistributor.city,
                      selectedDistributor.territory,
                    ]
                      .filter(Boolean)
                      .join(", ") || "N/A"}
                  </span>
                </div>
              </div>
            </div>

            {/* Parent Companies */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <Building2 className="w-4 h-4 text-[#22A2EA]" />
                Parent Company Connections ({selectedDistributor.parentCompanies.length})
              </div>
              {selectedDistributor.parentCompanies.length === 0 ? (
                <p className="text-slate-500">No parent company connections.</p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {selectedDistributor.parentCompanies.map((c) => (
                    <div
                      key={c.connectionId}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-medium text-slate-900">
                          {c.companyName}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {c.companyCode}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {c.isSponsored && (
                          <Badge variant="info">Sponsored</Badge>
                        )}
                        <Badge
                          variant={
                            c.connectionStatus === "ACTIVE"
                              ? "success"
                              : "neutral"
                          }
                        >
                          {c.connectionStatus}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Associated Users */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <Users className="w-4 h-4 text-[#22A2EA]" />
                Associated Users ({selectedDistributor.users.length})
              </div>
              {selectedDistributor.users.length === 0 ? (
                <p className="text-slate-500">No users found.</p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {selectedDistributor.users.map((u) => (
                    <div
                      key={u.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-medium text-slate-900">
                          {u.firstName} {u.lastName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {u.email}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <RoleBadge role={u.role} />
                        <UserStatusBadge status={u.status} />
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
                  {selectedDistributor.status === "ACTIVE"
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
                {selectedDistributor.status === "ACTIVE" ? (
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={updatingId === selectedDistributor.id}
                    onClick={() =>
                      handleStatusUpdate(selectedDistributor.id, "SUSPENDED")
                    }
                  >
                    {updatingId === selectedDistributor.id ? (
                      <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                    ) : (
                      <Ban className="w-3.5 h-3.5 mr-1" />
                    )}
                    Suspend Distributor
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    disabled={updatingId === selectedDistributor.id}
                    onClick={() =>
                      handleStatusUpdate(selectedDistributor.id, "ACTIVE")
                    }
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    {updatingId === selectedDistributor.id ? (
                      <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                    )}
                    {selectedDistributor.status === "SUSPENDED"
                      ? "Reactivate Distributor"
                      : "Activate Distributor"}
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
