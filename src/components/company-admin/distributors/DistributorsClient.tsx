"use client";

import React, { useMemo, useState, useTransition } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  FileSpreadsheet,
  MailPlus,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import type { ConnectionStatus } from "@/generated/prisma/client";
import type { CompanyDistributorConnectionItem } from "@/lib/company-admin/distributors";
import type { CompanyDistributorInvitationItem } from "@/lib/company-admin/invitations";
import {
  createDistributorInvitationAction,
  reactivateDistributorConnectionAction,
  refreshCompanyDistributorsAction,
  refreshDistributorInvitationsAction,
  resendDistributorInvitationAction,
  revokeDistributorInvitationAction,
  suspendDistributorConnectionAction,
} from "@/app/company-admin/distributors/actions";
import { DistributorTable } from "@/components/company-admin/distributors/DistributorTable";
import { DistributorInvitationsTable } from "@/components/company-admin/distributors/DistributorInvitationsTable";
import { DistributorDetailsDrawer } from "@/components/company-admin/distributors/DistributorDetailsDrawer";
import {
  AddDistributorModal,
  type CreateInvitationModalResult,
  type PreparedDistributorInvitationInput,
} from "@/components/company-admin/distributors/AddDistributorModal";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface DistributorsClientProps {
  initialDistributors: CompanyDistributorConnectionItem[];
  initialInvitations: CompanyDistributorInvitationItem[];
  initialError?: string | null;
}

type StatusTab = "ALL" | "ACTIVE" | "SUSPENDED" | "PENDING" | "INVITATIONS";

export function DistributorsClient({
  initialDistributors,
  initialInvitations,
  initialError = null,
}: DistributorsClientProps) {
  const [distributors, setDistributors] =
    useState<CompanyDistributorConnectionItem[]>(initialDistributors);
  const [invitations, setInvitations] =
    useState<CompanyDistributorInvitationItem[]>(initialInvitations);
  const [loadError, setLoadError] = useState<string | null>(initialError);
  const [activeTab, setActiveTab] = useState<StatusTab>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTerritory, setSelectedTerritory] = useState("all");

  const [selectedDistributor, setSelectedDistributor] =
    useState<CompanyDistributorConnectionItem | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [resentLinkInfo, setResentLinkInfo] = useState<{
    businessName: string;
    email: string;
    invitationUrl: string;
  } | null>(null);
  const [resentCopied, setResentCopied] = useState(false);

  const [suspendTarget, setSuspendTarget] =
    useState<CompanyDistributorConnectionItem | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [suspendError, setSuspendError] = useState("");

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isRefreshing, startRefreshTransition] = useTransition();
  const [isMutating, startMutateTransition] = useTransition();

  const addToast = (toast: Omit<ToastMessage, "id">) => {
    setToasts((prev) => [
      ...prev,
      { ...toast, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}` },
    ]);
  };

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const territories = useMemo(() => {
    const set = new Set<string>();
    distributors.forEach((d) => {
      if (d.territory) set.add(d.territory);
    });
    return Array.from(set).sort();
  }, [distributors]);

  const filteredDistributors = useMemo(() => {
    return distributors.filter((d) => {
      const matchesTab =
        activeTab === "ALL" || d.connectionStatus === (activeTab as ConnectionStatus);
      const matchesTerritory =
        selectedTerritory === "all" || d.territory === selectedTerritory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        d.businessName.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        (d.distributorCodeForCompany?.toLowerCase().includes(q) ?? false) ||
        (d.panVat?.toLowerCase().includes(q) ?? false) ||
        (d.contactPerson?.toLowerCase().includes(q) ?? false) ||
        (d.email?.toLowerCase().includes(q) ?? false) ||
        (d.territory?.toLowerCase().includes(q) ?? false) ||
        (d.city?.toLowerCase().includes(q) ?? false);

      return matchesTab && matchesTerritory && matchesSearch;
    });
  }, [distributors, activeTab, selectedTerritory, searchQuery]);

  const filteredInvitations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return invitations.filter((inv) => {
      const matchesTerritory =
        selectedTerritory === "all" || inv.territory === selectedTerritory;
      const matchesSearch =
        !q ||
        inv.businessName.toLowerCase().includes(q) ||
        inv.email.toLowerCase().includes(q) ||
        inv.panVat.toLowerCase().includes(q) ||
        (inv.partnerCode?.toLowerCase().includes(q) ?? false) ||
        `${inv.firstName} ${inv.lastName}`.toLowerCase().includes(q) ||
        inv.territory.toLowerCase().includes(q) ||
        inv.effectiveStatus.toLowerCase().includes(q);
      return matchesTerritory && matchesSearch;
    });
  }, [invitations, selectedTerritory, searchQuery]);

  const activeCount = distributors.filter((d) => d.connectionStatus === "ACTIVE").length;
  const suspendedCount = distributors.filter((d) => d.connectionStatus === "SUSPENDED").length;
  const pendingCount = distributors.filter((d) => d.connectionStatus === "PENDING").length;
  const invitationCount = invitations.length;

  const handleRefresh = () => {
    startRefreshTransition(async () => {
      const [distResult, invResult] = await Promise.all([
        refreshCompanyDistributorsAction(),
        refreshDistributorInvitationsAction(),
      ]);

      if (!distResult.ok) {
        setLoadError(distResult.error);
        addToast({
          type: "error",
          title: "Refresh Failed",
          description: distResult.error,
        });
        return;
      }

      setLoadError(null);
      setDistributors(distResult.data);
      if (invResult.ok) {
        setInvitations(invResult.data);
      }
      if (selectedDistributor) {
        const updatedSelected = distResult.data.find(
          (item) => item.connectionId === selectedDistributor.connectionId
        );
        if (updatedSelected) {
          setSelectedDistributor(updatedSelected);
        }
      }
    });
  };

  const handleOpenDrawer = (dist: CompanyDistributorConnectionItem) => {
    setSelectedDistributor(dist);
    setIsDrawerOpen(true);
  };

  const handleOpenSuspend = (dist: CompanyDistributorConnectionItem) => {
    setSuspendTarget(dist);
    setSuspendReason("");
    setSuspendError("");
  };

  const handleConfirmSuspend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!suspendTarget) return;

    const trimmed = suspendReason.trim();
    if (trimmed.length < 3) {
      setSuspendError("Please enter a reason (at least 3 characters) for suspending this connection.");
      return;
    }

    setSuspendError("");
    const targetId = suspendTarget.connectionId;

    startMutateTransition(async () => {
      const result = await suspendDistributorConnectionAction({
        connectionId: targetId,
        reason: trimmed,
      });

      if (!result.ok) {
        setSuspendError(result.error);
        return;
      }

      setDistributors((prev) =>
        prev.map((item) =>
          item.connectionId === result.data.connectionId ? result.data : item
        )
      );
      if (selectedDistributor?.connectionId === result.data.connectionId) {
        setSelectedDistributor(result.data);
      }
      setSuspendTarget(null);
      setSuspendReason("");
      addToast({
        type: "success",
        title: "Connection Suspended",
        description: `${result.data.businessName} has been suspended and no longer has catalog access.`,
      });
    });
  };

  const handleReactivate = (dist: CompanyDistributorConnectionItem) => {
    startMutateTransition(async () => {
      const result = await reactivateDistributorConnectionAction({
        connectionId: dist.connectionId,
      });

      if (!result.ok) {
        addToast({
          type: "error",
          title: "Reactivation Failed",
          description: result.error,
        });
        return;
      }

      setDistributors((prev) =>
        prev.map((item) =>
          item.connectionId === result.data.connectionId ? result.data : item
        )
      );
      if (selectedDistributor?.connectionId === result.data.connectionId) {
        setSelectedDistributor(result.data);
      }
      addToast({
        type: "success",
        title: "Connection Reactivated",
        description: `${result.data.businessName} is now active again.`,
      });
    });
  };

  const handleCreateInvitation = async (
    payload: PreparedDistributorInvitationInput
  ): Promise<CreateInvitationModalResult> => {
    const result = await createDistributorInvitationAction(payload);
    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    setInvitations((prev) => [result.data.invitation, ...prev]);
    setActiveTab("INVITATIONS");
    addToast({
      type: "success",
      title: "Invitation Created",
      description: `Sponsored invitation generated for ${result.data.invitation.businessName}.`,
    });

    return {
      ok: true,
      invitationUrl: result.data.invitationUrl,
      businessName: result.data.invitation.businessName,
      adminEmail: result.data.invitation.email,
    };
  };

  const handleRevokeInvitation = (invitation: CompanyDistributorInvitationItem) => {
    startMutateTransition(async () => {
      const result = await revokeDistributorInvitationAction({
        invitationId: invitation.id,
      });
      if (!result.ok) {
        addToast({
          type: "error",
          title: "Revoke Failed",
          description: result.error,
        });
        return;
      }

      setInvitations((prev) =>
        prev.map((item) => (item.id === result.data.id ? result.data : item))
      );
      addToast({
        type: "success",
        title: "Invitation Revoked",
        description: `Invitation for ${result.data.email} has been revoked.`,
      });
    });
  };

  const handleResendInvitation = (invitation: CompanyDistributorInvitationItem) => {
    startMutateTransition(async () => {
      const result = await resendDistributorInvitationAction({
        invitationId: invitation.id,
      });
      if (!result.ok) {
        addToast({
          type: "error",
          title: "Resend Failed",
          description: result.error,
        });
        return;
      }

      setInvitations((prev) => [
        result.data.invitation,
        ...prev.map((item) =>
          item.id === invitation.id
            ? {
                ...item,
                status: "REVOKED" as const,
                effectiveStatus: "REVOKED" as const,
              }
            : item
        ),
      ]);
      setResentCopied(false);
      setResentLinkInfo({
        businessName: result.data.invitation.businessName,
        email: result.data.invitation.email,
        invitationUrl: result.data.invitationUrl,
      });
      addToast({
        type: "success",
        title: "Invitation Resent",
        description: `A fresh 7-day invitation link has been generated for ${result.data.invitation.email}.`,
      });
    });
  };

  const handleCopyResentUrl = async () => {
    if (!resentLinkInfo) return;
    try {
      await navigator.clipboard.writeText(resentLinkInfo.invitationUrl);
      setResentCopied(true);
      setTimeout(() => setResentCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in non-HTTPS contexts
    }
  };

  const handleExportCSV = () => {
    const csvRows = [
      ["Code", "BusinessName", "ContactPerson", "Email", "Territory", "PAN_VAT", "Status"],
      ...filteredDistributors.map((d) => [
        d.distributorCodeForCompany || d.code,
        d.businessName,
        d.contactPerson || "",
        d.email || "",
        d.territory || "",
        d.panVat || "",
        d.connectionStatus,
      ]),
    ]
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csvRows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `distributors_export_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    addToast({
      type: "info",
      title: "Export Ready",
      description: "Distributors list exported to CSV format.",
    });
  };

  return (
    <div className="space-y-4">
      {/* 1. TOP HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-slate-700" />
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Distributors Registry
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage connected FMCG distribution partners, connection statuses, and sponsored onboarding
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={filteredDistributors.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors disabled:opacity-50"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => setIsInviteModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-white bg-[#162B4C] hover:bg-[#0F1D33] shadow-xs transition-colors"
          >
            <MailPlus className="w-3.5 h-3.5" />
            Invite Distributor
          </button>
        </div>
      </div>

      {/* Error State Banner */}
      {loadError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-center justify-between gap-3 text-xs text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{loadError}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="border-red-200 bg-white text-red-700 hover:bg-red-100"
          >
            Retry
          </Button>
        </div>
      )}

      {/* 2. TABS ROW */}
      <div className="flex items-center gap-6 border-b border-slate-200 overflow-x-auto">
        {(
          [
            { key: "ALL", label: "All Partners", count: distributors.length },
            { key: "ACTIVE", label: "Active", count: activeCount },
            { key: "SUSPENDED", label: "Suspended", count: suspendedCount },
            { key: "PENDING", label: "Pending", count: pendingCount },
            { key: "INVITATIONS", label: "Invitations", count: invitationCount },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
              activeTab === tab.key
                ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {tab.label}
            <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
              ({tab.count})
            </span>
          </button>
        ))}
      </div>

      {/* 3. FILTER & SEARCH BAR */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative min-w-[280px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search business name, code, contact, email, or territory..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          />
        </div>

        <select
          value={selectedTerritory}
          onChange={(e) => setSelectedTerritory(e.target.value)}
          className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
        >
          <option value="all">All Territories</option>
          {territories.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* 4. DISTRIBUTORS OR INVITATIONS TABLE */}
      {activeTab === "INVITATIONS" ? (
        <DistributorInvitationsTable
          invitations={filteredInvitations}
          isLoading={isRefreshing}
          isMutating={isMutating}
          onRevoke={handleRevokeInvitation}
          onResend={handleResendInvitation}
        />
      ) : (
        <DistributorTable
          distributors={filteredDistributors}
          isLoading={isRefreshing}
          onDistributorClick={handleOpenDrawer}
          onSuspendDistributor={handleOpenSuspend}
          onReactivateDistributor={handleReactivate}
        />
      )}

      {/* 5. DISTRIBUTOR DETAILS DRAWER */}
      <DistributorDetailsDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        distributor={selectedDistributor}
        onSuspend={handleOpenSuspend}
        onReactivate={handleReactivate}
        isMutating={isMutating}
      />

      {/* 6. INVITE DISTRIBUTOR MODAL */}
      <AddDistributorModal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        onSubmitInvitation={handleCreateInvitation}
      />

      {/* 6b. RESENT INVITATION COPY URL DIALOG */}
      <Dialog
        open={Boolean(resentLinkInfo)}
        onOpenChange={(open) => {
          if (!open) setResentLinkInfo(null);
        }}
      >
        <DialogContent className="bg-white border-slate-200 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New Invitation Link Ready</DialogTitle>
            <DialogDescription>
              The previous invitation for{" "}
              <span className="font-semibold text-slate-800">
                {resentLinkInfo?.businessName}
              </span>{" "}
              has been invalidated. Share this new 7-day link with{" "}
              <span className="font-mono text-slate-800">
                {resentLinkInfo?.email}
              </span>
              .
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              readOnly
              value={resentLinkInfo?.invitationUrl ?? ""}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] text-slate-800 focus:outline-none"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyResentUrl}
              className="shrink-0 gap-1.5"
            >
              {resentCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </>
              )}
            </Button>
          </div>
          <DialogFooter>
            <Button
              type="button"
              size="sm"
              onClick={() => setResentLinkInfo(null)}
              className="bg-[#162B4C] hover:bg-[#0F1D33] text-white"
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 7. SUSPEND CONNECTION REASON DIALOG */}
      <Dialog
        open={Boolean(suspendTarget)}
        onOpenChange={(open) => {
          if (!open && !isMutating) {
            setSuspendTarget(null);
            setSuspendError("");
          }
        }}
      >
        <DialogContent className="bg-white border-slate-200 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Suspend Distributor Connection</DialogTitle>
            <DialogDescription>
              Suspending{" "}
              <span className="font-semibold text-slate-800">
                {suspendTarget?.businessName}
              </span>{" "}
              will immediately revoke their access to your product catalog and connected resources.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmSuspend} className="space-y-3 text-xs">
            {suspendError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700">
                {suspendError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Suspension Reason <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                placeholder="Provide a clear reason (e.g. overdue credit settlement, compliance review, territory change)..."
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isMutating}
                onClick={() => setSuspendTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isMutating}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {isMutating ? "Suspending..." : "Confirm Suspension"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 8. TOAST CONTAINER */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}
