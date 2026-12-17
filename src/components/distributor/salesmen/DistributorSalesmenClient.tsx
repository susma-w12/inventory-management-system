"use client";

import React, { useState, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  Users,
  UserCheck,
  ClipboardList,
  CheckCircle2,
  Phone,
  MapPin,
  AlertCircle,
  Clock,
  Mail,
  Calendar,
  Package,
  Send,
  XCircle,
  Copy,
  Route,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DateField } from "@/components/ui/date-field";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from "@/components/ui/pagination";
import type {
  DistributorSalesmanItem,
  DistributorSalesmenDirectoryData,
  SalesmanInvitationItem,
  UiActivityStatus,
} from "@/lib/distributor/salesmen";
import {
  inviteSalesmanAction,
  resendSalesmanInvitationAction,
  revokeSalesmanInvitationAction,
  updateSalesmanAction,
} from "@/app/distributor/salesmen/actions";
import { AssignRouteModal } from "@/components/distributor/salesmen/AssignRouteModal";
import { ManageRoutesModal } from "@/components/distributor/beats/ManageRoutesModal";

function getActivityBadgeVariant(status: UiActivityStatus) {
  switch (status) {
    case "Active":
      return "success" as const;
    case "Idle":
      return "warning" as const;
    case "Inactive":
      return "danger" as const;
  }
}

interface DistributorSalesmenClientProps {
  initialData: DistributorSalesmenDirectoryData;
}

export function DistributorSalesmenClient({
  initialData,
}: DistributorSalesmenClientProps) {
  const router = useRouter();
  const [salesmen, setSalesmen] = useState<DistributorSalesmanItem[]>(
    initialData.salesmen
  );
  const [invitations, setInvitations] = useState<SalesmanInvitationItem[]>(
    initialData.invitations
  );
  const [dbBeats, setDbBeats] = useState<string[]>(initialData.beats);

  const [searchQuery, setSearchQuery] = useState("");
  const [beatFilter, setBeatFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | UiActivityStatus>(
    "all"
  );
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Add / Edit Dialog State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSalesman, setEditingSalesman] =
    useState<DistributorSalesmanItem | null>(null);
  const [formFullName, setFormFullName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formDateJoined, setFormDateJoined] = useState("");
  const [formStatus, setFormStatus] = useState<"Active" | "Inactive">("Active");
  const [formError, setFormError] = useState<string | null>(null);

  // View Profile Dialog State
  const [viewingSalesman, setViewingSalesman] =
    useState<DistributorSalesmanItem | null>(null);

  // Assign Route Modal State
  const [beatOptionsData, setBeatOptionsData] = useState(
    initialData.beatOptions
  );
  const [retailerOptionsData, setRetailerOptionsData] = useState(
    initialData.retailerOptions
  );
  const [isAssignRouteOpen, setIsAssignRouteOpen] = useState(false);
  const [isManageRoutesOpen, setIsManageRoutesOpen] = useState(false);
  const [assignRouteInitialSalesmanId, setAssignRouteInitialSalesmanId] =
    useState<string | null>(null);
  const [assignRouteKey, setAssignRouteKey] = useState(0);

  // Toast Notification + Optional Invite Link Banner
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [latestInviteUrl, setLatestInviteUrl] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 6000);
  };

  const applyDirectoryData = (data: DistributorSalesmenDirectoryData) => {
    setSalesmen(data.salesmen);
    setInvitations(data.invitations);
    setDbBeats(data.beats);
    setBeatOptionsData(data.beatOptions);
    setRetailerOptionsData(data.retailerOptions);
  };

  const openAssignRouteModal = (salesmanId?: string | null) => {
    setAssignRouteInitialSalesmanId(salesmanId ?? null);
    setAssignRouteKey((k) => k + 1);
    setIsAssignRouteOpen(true);
  };

  const beatOptions = useMemo(() => {
    const merged = new Set<string>(dbBeats);
    for (const sm of salesmen) {
      for (const beat of sm.assignedBeats) {
        if (beat.name) merged.add(beat.name);
      }
    }
    return Array.from(merged).sort((a, b) => a.localeCompare(b));
  }, [dbBeats, salesmen]);

  // Bento KPI Metrics
  const kpis = useMemo(() => {
    const total = salesmen.length;
    const activeToday = salesmen.filter(
      (s) => s.activityStatus === "Active"
    ).length;
    const ordersBooked = salesmen.reduce(
      (sum, s) => sum + s.ordersThisMonth,
      0
    );
    return { total, activeToday, ordersBooked };
  }, [salesmen]);

  // Next auto-generated salesman code preview (e.g., SM-KTM-08)
  const nextAutoCode = useMemo(() => {
    let maxNum = 0;
    for (const s of salesmen) {
      const match = s.code.match(/SM-KTM-(\d+)/i);
      if (match) {
        const parsed = parseInt(match[1], 10);
        if (!isNaN(parsed) && parsed > maxNum) maxNum = parsed;
      }
    }
    for (const inv of invitations) {
      const match = inv.salesmanCode.match(/SM-KTM-(\d+)/i);
      if (match) {
        const parsed = parseInt(match[1], 10);
        if (!isNaN(parsed) && parsed > maxNum) maxNum = parsed;
      }
    }
    return `SM-KTM-${String(maxNum + 1).padStart(2, "0")}`;
  }, [salesmen, invitations]);

  // Filtered Salesmen
  const filteredSalesmen = useMemo(() => {
    return salesmen.filter((s) => {
      if (statusFilter !== "all" && s.activityStatus !== statusFilter) {
        return false;
      }
      if (
        beatFilter !== "all" &&
        !s.assignedBeats.some((b) => b.name === beatFilter) &&
        s.assignedBeat !== beatFilter
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          s.phone.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.assignedBeat.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [salesmen, statusFilter, beatFilter, searchQuery]);

  // Pagination
  const totalPages = Math.ceil(filteredSalesmen.length / pageSize) || 1;
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSalesmen = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredSalesmen.slice(startIndex, startIndex + pageSize);
  }, [filteredSalesmen, safePage, pageSize]);

  const startItemIndex =
    filteredSalesmen.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItemIndex = Math.min(safePage * pageSize, filteredSalesmen.length);

  const openAddModal = () => {
    setEditingSalesman(null);
    setFormFullName("");
    setFormPhone("");
    setFormEmail("");
    setFormDateJoined(new Date().toISOString().split("T")[0]);
    setFormStatus("Active");
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditModal = (salesman: DistributorSalesmanItem) => {
    setEditingSalesman(salesman);
    setFormFullName(salesman.fullName);
    setFormPhone(salesman.phone === "—" ? "" : salesman.phone);
    setFormEmail(salesman.email);
    setFormDateJoined(salesman.joinedDate);
    setFormStatus(
      salesman.activityStatus === "Inactive" ? "Inactive" : "Active"
    );
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleSaveSalesman = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = formFullName.trim();
    const trimmedPhone = formPhone.trim();
    const trimmedEmail = formEmail.trim();
    const dateJoined =
      formDateJoined || new Date().toISOString().split("T")[0];

    if (!trimmedName) {
      setFormError("Full Name is required.");
      return;
    }
    if (!trimmedPhone) {
      setFormError("Phone Number is required.");
      return;
    }
    if (!trimmedEmail) {
      setFormError("Email Address is required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError("Please enter a valid Email Address.");
      return;
    }

    setFormError(null);

    startTransition(async () => {
      if (editingSalesman) {
        const res = await updateSalesmanAction(editingSalesman.id, {
          fullName: trimmedName,
          phone: trimmedPhone,
          dateJoined,
          activityStatus: formStatus,
        });

        if (!res.ok) {
          setFormError(res.error);
          return;
        }

        applyDirectoryData(res.data.directory);
        if (viewingSalesman?.id === editingSalesman.id) {
          const refreshed = res.data.directory.salesmen.find(
            (item) => item.id === editingSalesman.id
          );
          if (refreshed) {
            setViewingSalesman(refreshed);
          }
        }
        setIsFormOpen(false);
        setEditingSalesman(null);
        showToast(
          `Salesman ${trimmedName} (${editingSalesman.code}) updated.`
        );
      } else {
        const res = await inviteSalesmanAction({
          fullName: trimmedName,
          phone: trimmedPhone,
          email: trimmedEmail,
          dateJoined,
        });

        if (!res.ok) {
          setFormError(res.error);
          return;
        }

        applyDirectoryData(res.data.directory);
        setCurrentPage(1);
        setIsFormOpen(false);
        setEditingSalesman(null);
        setLatestInviteUrl(
          res.data.emailSent ? null : res.data.invitationUrl
        );
        showToast(
          res.data.emailSent
            ? `Invitation sent to ${res.data.email} (${res.data.salesmanCode}).`
            : `Invitation created for ${res.data.email} (${res.data.salesmanCode}).`
        );
      }
    });
  };

  const handleResendInvitation = (invitationId: string, email: string) => {
    startTransition(async () => {
      const res = await resendSalesmanInvitationAction(invitationId);
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      applyDirectoryData(res.data.directory);
      setLatestInviteUrl(res.data.emailSent ? null : res.data.invitationUrl);
      showToast(
        res.data.emailSent
          ? `Invitation resent to ${email}.`
          : `Invitation link refreshed for ${email}.`
      );
    });
  };

  const handleRevokeInvitation = (invitationId: string, email: string) => {
    startTransition(async () => {
      const res = await revokeSalesmanInvitationAction(invitationId);
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      applyDirectoryData(res.data.directory);
      showToast(`Invitation for ${email} revoked.`);
    });
  };

  return (
    <div className="space-y-5">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-xs flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-emerald-600 hover:text-emerald-900 font-bold ml-4"
            aria-label="Dismiss notification"
          >
            &times;
          </button>
        </div>
      )}

      {/* Copyable Invitation Link (shown when email delivery is skipped in dev) */}
      {latestInviteUrl && (
        <div className="bg-blue-50 border border-blue-200 text-blue-900 px-4 py-3 rounded-lg text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-xs">
          <div className="min-w-0">
            <span className="font-semibold">Invitation Activation Link: </span>
            <span className="font-mono break-all text-blue-800">
              {latestInviteUrl}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                navigator.clipboard?.writeText(latestInviteUrl);
                showToast("Invitation link copied to clipboard.");
              }}
              className="h-7 text-xs border-blue-300 text-blue-800 bg-white hover:bg-blue-100"
            >
              <Copy className="w-3 h-3 mr-1" />
              Copy Link
            </Button>
            <button
              type="button"
              onClick={() => setLatestInviteUrl(null)}
              className="text-blue-700 hover:text-blue-950 font-bold px-1"
              aria-label="Dismiss invite link"
            >
              &times;
            </button>
          </div>
        </div>
      )}

      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Salesmen Directory
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage field agents, assign beats, and track order activity.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsManageRoutesOpen(true)}
            size="sm"
            className="border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs text-xs h-9 px-3.5"
          >
            <MapPin className="w-3.5 h-3.5" />
            Manage Routes
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => openAssignRouteModal()}
            size="sm"
            className="border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs text-xs h-9 px-3.5"
          >
            <Route className="w-3.5 h-3.5" />
            Assign Route
          </Button>
          <Button
            type="button"
            onClick={openAddModal}
            size="sm"
            className="bg-slate-900 hover:bg-slate-800 text-white shadow-xs text-xs h-9 px-3.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Salesman
          </Button>
        </div>
      </div>

      {/* 2. Bento KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Total Salesmen */}
        <button
          type="button"
          onClick={() => {
            setStatusFilter("all");
            setCurrentPage(1);
          }}
          aria-pressed={statusFilter === "all"}
          className={`flex items-center gap-4 px-4 py-3.5 bg-white rounded-xl border text-left w-full transition-all cursor-pointer ${
            statusFilter === "all"
              ? "border-slate-900 ring-1 ring-slate-900/5 shadow-sm"
              : "border-slate-200 hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="w-[38px] h-[38px] rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Total Salesmen
            </div>
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {kpis.total}
            </div>
          </div>
        </button>

        {/* Card 2: Active Today */}
        <button
          type="button"
          onClick={() => {
            setStatusFilter("Active");
            setCurrentPage(1);
          }}
          aria-pressed={statusFilter === "Active"}
          className={`flex items-center gap-4 px-4 py-3.5 bg-white rounded-xl border text-left w-full transition-all cursor-pointer ${
            statusFilter === "Active"
              ? "border-slate-900 ring-1 ring-slate-900/5 shadow-sm"
              : "border-slate-200 hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="w-[38px] h-[38px] rounded-lg bg-emerald-50/70 border border-emerald-200/70 text-emerald-700 flex items-center justify-center shrink-0">
            <UserCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Active Today
            </div>
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {kpis.activeToday}
            </div>
          </div>
        </button>

        {/* Card 3: Orders Booked (This Month) */}
        <div className="flex items-center gap-4 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-blue-50/70 border border-blue-200/70 text-blue-700 flex items-center justify-center shrink-0">
            <ClipboardList className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Orders Booked (This Month)
            </div>
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {kpis.ordersBooked} Orders
            </div>
          </div>
        </div>
      </div>

      {/* 3. Search & Beat Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search name, code, phone, or beat..."
              className="pl-9 text-xs h-9 bg-white border-slate-200 rounded-lg"
            />
          </div>

          <select
            aria-label="Filter by Beat"
            value={beatFilter}
            onChange={(e) => {
              setBeatFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-slate-900 shadow-2xs cursor-pointer"
          >
            <option value="all">All Beats / Areas</option>
            {beatOptions.map((beat) => (
              <option key={beat} value={beat}>
                {beat}
              </option>
            ))}
          </select>
        </div>

        <select
          aria-label="Filter by Activity Status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as "all" | UiActivityStatus);
            setCurrentPage(1);
          }}
          className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-slate-900 shadow-2xs cursor-pointer self-start sm:self-auto"
        >
          <option value="all">Activity: All</option>
          <option value="Active">Activity: Active</option>
          <option value="Idle">Activity: Idle</option>
          <option value="Inactive">Activity: Inactive</option>
        </select>
      </div>

      {/* 4. Salesmen Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4 min-w-[180px]">
                  Salesman Name &amp; Code
                </th>
                <th className="py-3 px-4 min-w-[140px]">Contact</th>
                <th className="py-3 px-4 min-w-[190px]">Assigned Beat</th>
                <th className="py-3 px-4 min-w-[110px] text-right">
                  Orders Today
                </th>
                <th className="py-3 px-4 min-w-[150px]">Last Active</th>
                <th className="py-3 px-4 min-w-[120px]">Activity Status</th>
                <th className="py-3 px-4 w-44 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedSalesmen.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-14 text-center text-slate-400">
                    No salesmen found matching the selected filters.
                  </td>
                </tr>
              ) : (
                paginatedSalesmen.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => setViewingSalesman(s)}
                    className="hover:bg-slate-50/75 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">
                        {s.fullName}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {s.code}
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {s.phone}
                    </td>

                    <td className="py-3 px-4 text-slate-700 font-medium">
                      <span
                        title={
                          s.assignedBeats.length > 0
                            ? s.assignedBeats.map((b) => b.name).join(", ")
                            : "No beats assigned"
                        }
                        className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium tabular-nums cursor-default"
                      >
                        {s.assignedBeats.length}{" "}
                        {s.assignedBeats.length === 1 ? "Beat" : "Beats"}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span className="font-mono font-semibold tabular-nums text-slate-900">
                        {s.ordersToday}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {s.lastActive}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <Badge variant={getActivityBadgeVariant(s.activityStatus)}>
                        {s.activityStatus}
                      </Badge>
                    </td>

                    <td
                      className="py-3 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setViewingSalesman(s)}
                          className="text-xs border-slate-200 text-slate-700 hover:bg-slate-50 h-8"
                        >
                          View Profile
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => openEditModal(s)}
                          className="text-xs text-slate-600 hover:text-slate-900 h-8 px-2.5"
                        >
                          Edit
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Pagination */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 pt-1">
        <div>
          Showing{" "}
          <span className="font-semibold text-slate-900">
            {startItemIndex}-{endItemIndex}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-900">
            {filteredSalesmen.length}
          </span>{" "}
          salesmen
        </div>

        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                disabled={safePage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              />
            </PaginationItem>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map(
              (pageNum) => (
                <PaginationItem key={pageNum}>
                  <PaginationLink
                    isActive={pageNum === safePage}
                    onClick={() => setCurrentPage(pageNum)}
                  >
                    {pageNum}
                  </PaginationLink>
                </PaginationItem>
              )
            )}

            <PaginationItem>
              <PaginationNext
                disabled={safePage === totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>

      {/* Pending / Expired Salesman Invitations (shown only when invitations exist) */}
      {invitations.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div>
              <h2 className="text-xs font-semibold text-slate-900">
                Pending Salesman Invitations ({invitations.length})
              </h2>
              <p className="text-[11px] text-slate-500">
                Invited salesmen appear in the main directory once they accept
                their invitation and set a password.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Salesman &amp; Code</th>
                  <th className="py-2.5 px-4">Email &amp; Phone</th>
                  <th className="py-2.5 px-4">Assigned Beat</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invitations.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/75">
                    <td className="py-2.5 px-4">
                      <div className="font-semibold text-slate-900">
                        {inv.fullName}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {inv.salesmanCode}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">
                      <div>{inv.email}</div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {inv.phone}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">
                      {inv.assignedBeat}
                    </td>
                    <td className="py-2.5 px-4">
                      <Badge
                        variant={
                          inv.effectiveStatus === "EXPIRED"
                            ? "danger"
                            : "warning"
                        }
                      >
                        {inv.effectiveStatus === "EXPIRED"
                          ? "Expired"
                          : "Pending"}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isPending}
                          onClick={() =>
                            handleResendInvitation(inv.id, inv.email)
                          }
                          className="text-xs border-slate-200 text-slate-700 h-7 px-2.5"
                        >
                          <Send className="w-3 h-3 mr-1" />
                          Resend
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={isPending}
                          onClick={() =>
                            handleRevokeInvitation(inv.id, inv.email)
                          }
                          className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 h-7 px-2.5"
                        >
                          <XCircle className="w-3 h-3 mr-1" />
                          Revoke
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Salesman Dialog */}
      <Dialog
        open={isFormOpen}
        onOpenChange={(open) => {
          if (!open) {
            setIsFormOpen(false);
            setEditingSalesman(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md bg-white border-slate-200">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              {editingSalesman ? "Edit Salesman" : "Add Salesman"}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {editingSalesman
                ? `Update profile details for ${editingSalesman.code}.`
                : `Invite a new field agent (${nextAutoCode}) via email to activate their account.`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveSalesman} className="space-y-4 pt-1">
            {formError && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="salesman-full-name"
                className="text-xs font-medium text-slate-700 block"
              >
                Full Name
              </label>
              <Input
                id="salesman-full-name"
                value={formFullName}
                onChange={(e) => setFormFullName(e.target.value)}
                placeholder="e.g., Ramesh Maharjan"
                className="text-xs h-9 bg-white border-slate-200"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="salesman-phone"
                className="text-xs font-medium text-slate-700 block"
              >
                Phone Number
              </label>
              <Input
                id="salesman-phone"
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                placeholder="e.g., +977 9841234567"
                className="text-xs h-9 bg-white border-slate-200"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="salesman-email"
                className="text-xs font-medium text-slate-700 block"
              >
                Email Address <span className="text-red-500">*</span>
              </label>
              <Input
                id="salesman-email"
                type="email"
                required
                readOnly={Boolean(editingSalesman)}
                disabled={Boolean(editingSalesman)}
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                placeholder="e.g., ramesh.maharjan@himalayantraders.com.np"
                className="text-xs h-9 bg-white border-slate-200 disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="salesman-date-joined"
                className="text-xs font-medium text-slate-700 block"
              >
                Date Joined
              </label>
              <DateField
                id="salesman-date-joined"
                value={formDateJoined}
                onChange={setFormDateJoined}
                className="text-xs h-9 bg-white border-slate-200"
              />
            </div>

            {editingSalesman && (
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-slate-700 block">
                  Status
                </span>
                <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5">
                  <div>
                    <div className="text-xs font-medium text-slate-900">
                      {formStatus === "Active" ? "Active" : "Inactive"}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {formStatus === "Active"
                        ? "Agent can log visits and book retailer orders."
                        : "Agent is paused from field operations."}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={formStatus === "Active"}
                    aria-label="Toggle salesman active status"
                    onClick={() =>
                      setFormStatus((prev) =>
                        prev === "Active" ? "Inactive" : "Active"
                      )
                    }
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-1 ${
                      formStatus === "Active" ? "bg-emerald-600" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                        formStatus === "Active"
                          ? "translate-x-4"
                          : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsFormOpen(false)}
                className="text-xs border-slate-200 text-slate-700 h-9"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isPending}
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs h-9"
              >
                {isPending
                  ? "Saving..."
                  : editingSalesman
                    ? "Save Changes"
                    : "Send Invitation"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Salesman Profile Dialog */}
      <Dialog
        open={Boolean(viewingSalesman)}
        onOpenChange={(open) => {
          if (!open) setViewingSalesman(null);
        }}
      >
        <DialogContent className="sm:max-w-md bg-white border-slate-200">
          {viewingSalesman && (
            <>
              <DialogHeader>
                <div className="flex items-start justify-between gap-3 pr-6">
                  <div>
                    <DialogTitle className="text-base font-bold text-slate-900">
                      {viewingSalesman.fullName}
                    </DialogTitle>
                    <DialogDescription className="text-xs font-mono text-slate-500 mt-0.5">
                      {viewingSalesman.code}
                    </DialogDescription>
                  </div>
                  <Badge
                    variant={getActivityBadgeVariant(
                      viewingSalesman.activityStatus
                    )}
                  >
                    {viewingSalesman.activityStatus}
                  </Badge>
                </div>
              </DialogHeader>

              <div className="divide-y divide-slate-100 text-xs">
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    Phone Number
                  </span>
                  <span className="font-mono font-medium text-slate-900">
                    {viewingSalesman.phone}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    Email
                  </span>
                  <span className="font-medium text-slate-900 truncate max-w-[240px]">
                    {viewingSalesman.email}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    Assigned Beat
                  </span>
                  <span className="font-medium text-slate-900 text-right">
                    {viewingSalesman.assignedBeat}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    Joined Date
                  </span>
                  <span className="font-mono text-slate-900">
                    {viewingSalesman.joinedDate}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    Last Active
                  </span>
                  <span className="font-medium text-slate-900">
                    {viewingSalesman.lastActive}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <ClipboardList className="w-3.5 h-3.5 text-slate-400" />
                    Orders This Month
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {viewingSalesman.ordersThisMonth}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-slate-400" />
                    Total Cases Booked
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {viewingSalesman.totalCasesBooked} Cases
                  </span>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setViewingSalesman(null)}
                  className="text-xs border-slate-200 text-slate-700 h-9"
                >
                  Close
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const targetId = viewingSalesman.id;
                    setViewingSalesman(null);
                    openAssignRouteModal(targetId);
                  }}
                  className="text-xs border-slate-200 text-slate-700 h-9"
                >
                  Assign Route
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const target = viewingSalesman;
                    setViewingSalesman(null);
                    openEditModal(target);
                  }}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs h-9"
                >
                  Edit Profile
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AssignRouteModal
        key={assignRouteKey}
        open={isAssignRouteOpen}
        onOpenChange={setIsAssignRouteOpen}
        salesmen={salesmen}
        beatOptions={beatOptionsData}
        retailerOptions={retailerOptionsData}
        initialSalesmanId={assignRouteInitialSalesmanId}
        onBeatCreated={(beat) => {
          setBeatOptionsData((prev) =>
            prev.some((b) => b.id === beat.id) ? prev : [...prev, beat]
          );
          setDbBeats((prev) =>
            prev.includes(beat.name) ? prev : [...prev, beat.name]
          );
          router.refresh();
        }}
        onSaved={(directory, summary) => {
          applyDirectoryData(directory);
          showToast(
            `Updated route for ${summary.salesmanName}: ${summary.assignedBeatCount} beat(s), ${summary.assignedRetailerCount} retailer(s)` +
              (summary.reassignedCount > 0
                ? ` (${summary.reassignedCount} reassigned)`
                : "")
          );
        }}
      />

      <ManageRoutesModal
        isOpen={isManageRoutesOpen}
        onClose={() => setIsManageRoutesOpen(false)}
        onRoutesUpdated={(updatedBeats) => {
          const active = updatedBeats.filter((b) => b.status === "ACTIVE");
          setDbBeats(active.map((b) => b.name));
          setBeatOptionsData(
            active.map((b) => ({
              id: b.id,
              code: b.code,
              name: b.name,
              area: b.area,
            }))
          );
          router.refresh();
        }}
      />
    </div>
  );
}
