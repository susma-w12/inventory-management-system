"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Eye,
  User,
  Building2,
  CheckCircle2,
  Ban,
  Loader2,
  ShieldAlert,
  KeyRound,
} from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/button";
import { RoleBadge, UserStatusBadge } from "./StatusBadge";
import { TablePagination } from "./TablePagination";

export interface SerializedUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  employeeCode: string | null;
  role: string;
  status: string;
  organizationId: string | null;
  organizationName: string | null;
  organizationType: string | null;
  organizationCode: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

const ROLE_OPTIONS = [
  "ALL",
  "PLATFORM_ADMIN",
  "COMPANY_ADMIN",
  "DISTRIBUTOR_ADMIN",
  "SALESMAN",
];

const STATUS_OPTIONS = ["ALL", "ACTIVE", "PENDING_ACTIVATION", "DISABLED"];

export function UsersClient({
  initialUsers,
  currentUserId,
}: {
  initialUsers: SerializedUser[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [users, setUsers] = useState<SerializedUser[]>(initialUsers);
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [reason, setReason] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedId) ?? null,
    [users, selectedId]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (statusFilter !== "ALL" && u.status !== statusFilter) return false;
      if (!q) return true;
      const fullName = `${u.firstName} ${u.lastName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.organizationName && u.organizationName.toLowerCase().includes(q))
      );
    });
  }, [users, roleFilter, statusFilter, searchQuery]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  async function handleSendPasswordReset(userId: string, email: string) {
    setResettingId(userId);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/platform-admin/users/${userId}/reset-password`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Failed to send password reset email.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: data.skipped
          ? `Password reset link generated for ${email}, but RESEND_API_KEY is not configured.`
          : `Password reset email sent to ${email}.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while sending password reset email.",
      });
    } finally {
      setResettingId(null);
    }
  }

  async function handleStatusUpdate(
    userId: string,
    nextStatus: "ACTIVE" | "DISABLED"
  ) {
    if (nextStatus === "DISABLED" && !reason.trim()) {
      setFeedback({
        type: "error",
        text: "A reason is required before deactivating a user account.",
      });
      return;
    }

    setUpdatingId(userId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/platform-admin/users/${userId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Failed to update user status.",
        });
        return;
      }

      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, status: data.status } : u))
      );
      setReason("");
      setFeedback({
        type: "success",
        text: `User status updated to ${data.status}.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while updating user status.",
      });
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          Users
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Inspect all platform users across companies and distributors, and manage account activation.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by role"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30"
          >
            {ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>
                {role === "ALL" ? "All Roles" : role.replace(/_/g, " ")}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30"
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st === "ALL" ? "All Statuses" : st.replace(/_/g, " ")}
              </option>
            ))}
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
            placeholder="Search by name, email, or organization..."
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
            No users match your current filter.
          </div>
        ) : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Login</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginated.map((user) => (
                  <tr
                    key={user.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">
                        {user.firstName} {user.lastName}
                        {user.id === currentUserId && (
                          <span className="ml-1.5 text-[10px] font-medium text-[#22A2EA]">
                            (You)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {user.email}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <RoleBadge role={user.role} />
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {user.organizationName ? (
                        <div>
                          <div className="font-medium">
                            {user.organizationName}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {user.organizationType} · {user.organizationCode}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">Platform Level</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <UserStatusBadge status={user.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {user.lastLoginAt
                        ? new Date(user.lastLoginAt).toLocaleString(undefined, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })
                        : "Never"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setFeedback(null);
                          setReason("");
                          setSelectedId(user.id);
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

      {/* User Details Drawer */}
      <Sheet
        isOpen={Boolean(selectedUser)}
        onClose={() => setSelectedId(null)}
        title={
          selectedUser
            ? `${selectedUser.firstName} ${selectedUser.lastName}`
            : "User Details"
        }
        description={selectedUser ? selectedUser.email : undefined}
        width="lg"
      >
        {selectedUser && (
          <div className="space-y-6 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <RoleBadge role={selectedUser.role} />
                <UserStatusBadge status={selectedUser.status} />
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                {selectedUser.id.slice(0, 8)}
              </span>
            </div>

            <div className="rounded-lg border border-slate-200 p-4 bg-slate-50/50 space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <User className="w-4 h-4 text-[#22A2EA]" />
                Account Profile
              </div>
              <dl className="space-y-1 text-slate-600">
                <div>
                  <dt className="inline text-slate-400">Email: </dt>
                  <dd className="inline font-medium text-slate-800">
                    {selectedUser.email}
                  </dd>
                </div>
                <div>
                  <dt className="inline text-slate-400">Phone: </dt>
                  <dd className="inline">{selectedUser.phone || "N/A"}</dd>
                </div>
                <div>
                  <dt className="inline text-slate-400">Employee Code: </dt>
                  <dd className="inline">
                    {selectedUser.employeeCode || "N/A"}
                  </dd>
                </div>
                <div>
                  <dt className="inline text-slate-400">Last Login: </dt>
                  <dd className="inline">
                    {selectedUser.lastLoginAt
                      ? new Date(selectedUser.lastLoginAt).toLocaleString(
                          undefined,
                          {
                            dateStyle: "medium",
                            timeStyle: "short",
                          }
                        )
                      : "Never"}
                  </dd>
                </div>
                <div>
                  <dt className="inline text-slate-400">Created: </dt>
                  <dd className="inline">
                    {new Date(selectedUser.createdAt).toLocaleString()}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-lg border border-slate-200 p-4 bg-slate-50/50 space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <Building2 className="w-4 h-4 text-[#22A2EA]" />
                Associated Organization
              </div>
              {selectedUser.organizationName ? (
                <div className="text-slate-700 space-y-1">
                  <div className="font-medium text-slate-900">
                    {selectedUser.organizationName}
                  </div>
                  <div className="text-slate-500">
                    Type: {selectedUser.organizationType} · Code:{" "}
                    {selectedUser.organizationCode}
                  </div>
                </div>
              ) : (
                <p className="text-slate-500">
                  Platform-level administrator (no tenant organization).
                </p>
              )}
            </div>

            {/* Activation Controls & Password Reset */}
            <div className="border-t border-slate-200 pt-4 space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <div>
                  <div className="font-semibold text-slate-800">
                    Password Recovery
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Send a Supabase password reset email to {selectedUser.email}.
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={resettingId === selectedUser.id}
                  onClick={() =>
                    handleSendPasswordReset(selectedUser.id, selectedUser.email)
                  }
                  className="h-8 text-xs shrink-0"
                >
                  {resettingId === selectedUser.id ? (
                    <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                  ) : (
                    <KeyRound className="w-3.5 h-3.5 mr-1" />
                  )}
                  Send Reset Email
                </Button>
              </div>

              {selectedUser.id === currentUserId ? (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-800">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Self-deactivation is blocked. You cannot deactivate your own
                    active Platform Admin account.
                  </span>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Reason{" "}
                      {selectedUser.status === "ACTIVE"
                        ? "(mandatory for deactivation)"
                        : "(optional)"}
                    </label>
                    <input
                      type="text"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Enter reason for status change..."
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30 focus:border-[#22A2EA]"
                    />
                  </div>
                  <div className="flex justify-end">
                    {selectedUser.status === "ACTIVE" ? (
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={updatingId === selectedUser.id}
                        onClick={() =>
                          handleStatusUpdate(selectedUser.id, "DISABLED")
                        }
                      >
                        {updatingId === selectedUser.id ? (
                          <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                        ) : (
                          <Ban className="w-3.5 h-3.5 mr-1" />
                        )}
                        Deactivate User
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        disabled={updatingId === selectedUser.id}
                        onClick={() =>
                          handleStatusUpdate(selectedUser.id, "ACTIVE")
                        }
                        className="bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        {updatingId === selectedUser.id ? (
                          <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        )}
                        Activate User
                      </Button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
