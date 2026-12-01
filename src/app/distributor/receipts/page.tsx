"use client";

import React, { useState, useMemo } from "react";
import {
  PackageCheck,
  Search,
  Truck,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Clock,
  Check,
  Printer,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/Sheet";
import { MOCK_DISTRIBUTOR_RECEIPTS } from "@/lib/mockData";
import { DistributorReceipt, DistributorReceiptLine } from "@/types";
import { ReceiveGoodsModal } from "@/components/distributor/receipts/ReceiveGoodsModal";
import { A4GoodsReceiptNote } from "@/components/distributor/receipts/A4GoodsReceiptNote";

export default function DistributorReceiptsPage() {
  const [receipts, setReceipts] = useState<DistributorReceipt[]>(MOCK_DISTRIBUTOR_RECEIPTS);
  const [activeTab, setActiveTab] = useState<"all" | "in_transit" | "completed" | "exception">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState<DistributorReceipt | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewingGrnReceipt, setViewingGrnReceipt] = useState<DistributorReceipt | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Tab counts
  const tabCounts = useMemo(() => {
    return {
      all: receipts.length,
      in_transit: receipts.filter((r) => r.Status === "in_transit").length,
      completed: receipts.filter((r) => r.Status === "completed").length,
      exception: receipts.filter((r) => r.Status === "exception").length,
    };
  }, [receipts]);

  const receivedVolume = useMemo(() => {
    return receipts
      .filter((r) => r.Status !== "in_transit")
      .reduce((sum, r) => {
        if (r.Items && r.Items.length > 0) {
          return (
            sum +
            r.Items.reduce(
              (itemSum, item) =>
                itemSum + (item.Received_Cases ?? item.Dispatched_Cases),
              0
            )
          );
        }
        return sum + r.Total_Cases;
      }, 0);
  }, [receipts]);

  // Filtered rows
  const filteredReceipts = useMemo(() => {
    return receipts.filter((r) => {
      // Tab filter
      if (activeTab === "in_transit" && r.Status !== "in_transit") return false;
      if (activeTab === "completed" && r.Status !== "completed") return false;
      if (activeTab === "exception" && r.Status !== "exception") return false;

      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesRef = r.Reference_No.toLowerCase().includes(q);
        const matchesSource = r.From_Location_Name.toLowerCase().includes(q);
        const matchesDriver = r.Driver_Name.toLowerCase().includes(q);
        const matchesVehicle = r.Vehicle_No.toLowerCase().includes(q);
        return matchesRef || matchesSource || matchesDriver || matchesVehicle;
      }
      return true;
    });
  }, [receipts, activeTab, searchQuery]);

  const handleOpenGRN = (receipt: DistributorReceipt) => {
    setSelectedReceipt(receipt);
    setIsModalOpen(true);
  };

  const handleConfirmGRN = (
    receiptId: string,
    updatedItems: DistributorReceiptLine[],
    remarks: string
  ) => {
    const today = new Date().toISOString().split("T")[0];
    const hasDamages = updatedItems.some((i) => (i.Exception_Cases ?? 0) > 0);
    const newStatus = hasDamages ? "exception" : "completed";
    const totalReceived = updatedItems.reduce((sum, i) => sum + (i.Received_Cases ?? 0), 0);

    setReceipts((prev) =>
      prev.map((r) => {
        if (r.Receipt_ID === receiptId) {
          return {
            ...r,
            Status: newStatus,
            Received_Date: today,
            Items: updatedItems,
          };
        }
        return r;
      })
    );

    setToastMessage(
      `GRN Acknowledged: Received ${totalReceived} Cases from consignment ${selectedReceipt?.Reference_No}. Teku Godown stock updated.`
    );
    setTimeout(() => setToastMessage(null), 5000);
  };

  return (
    <div className="space-y-6">
      <div className={viewingGrnReceipt ? "space-y-6 print:hidden" : "space-y-6"}>
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-xs flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-emerald-600 hover:text-emerald-900 font-bold ml-4"
          >
            &times;
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-1 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Inbound
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Receive and verify incoming consignments dispatched from Company Central &amp; Regional Depots.
          </p>
        </div>
      </div>

      {/* 3 Compact Bento KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: In-Transit Deliveries */}
        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
            <Truck className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              In-Transit Deliveries
            </div>
            <div className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {tabCounts.in_transit} {tabCounts.in_transit === 1 ? "Truck" : "Trucks"}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Awaiting receipt
            </div>
          </div>
        </div>

        {/* Card 2: Exceptions Logged */}
        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-rose-50/70 border border-rose-200/70 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Exceptions Logged
            </div>
            <div className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {tabCounts.exception} {tabCounts.exception === 1 ? "GRN" : "GRNs"}
            </div>
            <div className="text-[11px] text-rose-600 font-medium mt-0.5">
              Shortage or damage
            </div>
          </div>
        </div>

        {/* Card 3: Received Volume */}
        <div className="flex items-center gap-3.5 px-4 py-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
          <div className="w-[38px] h-[38px] rounded-lg bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
            <PackageCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500">
              Received Volume
            </div>
            <div className="text-xl font-semibold tracking-tight tabular-nums text-slate-900 leading-tight mt-0.5">
              {receivedVolume} Cases
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              This month
            </div>
          </div>
        </div>
      </div>

      {/* Tabs & Search Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg text-xs font-medium text-slate-600 w-fit">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              activeTab === "all"
                ? "bg-white text-slate-900 font-semibold shadow-2xs"
                : "hover:text-slate-900"
            }`}
          >
            All Inbound ({tabCounts.all})
          </button>
          <button
            onClick={() => setActiveTab("in_transit")}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              activeTab === "in_transit"
                ? "bg-white text-slate-900 font-semibold shadow-2xs"
                : "hover:text-slate-900"
            }`}
          >
            In-Transit ({tabCounts.in_transit})
          </button>
          <button
            onClick={() => setActiveTab("completed")}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              activeTab === "completed"
                ? "bg-white text-slate-900 font-semibold shadow-2xs"
                : "hover:text-slate-900"
            }`}
          >
            Completed GRN ({tabCounts.completed})
          </button>
          <button
            onClick={() => setActiveTab("exception")}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              activeTab === "exception"
                ? "bg-white text-slate-900 font-semibold shadow-2xs"
                : "hover:text-slate-900"
            }`}
          >
            Exceptions ({tabCounts.exception})
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search consignment ref, driver, vehicle..."
            className="pl-9 text-xs h-9 bg-white border-slate-200"
          />
        </div>
      </div>

      {/* Receipts Table (Exactly 7 Columns) */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden w-full min-w-0">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4 min-w-[150px]">Consignment Ref</th>
                <th className="py-3 px-4 min-w-[180px]">Source Facility</th>
                <th className="py-3 px-4 min-w-[140px]">Volume</th>
                <th className="py-3 px-4 min-w-[180px]">Vehicle &amp; Driver</th>
                <th className="py-3 px-4 min-w-[120px]">Status</th>
                <th className="py-3 px-4 min-w-[120px]">Received Date</th>
                <th className="py-3 px-4 w-32 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredReceipts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No inbound receipts found for this filter.
                  </td>
                </tr>
              ) : (
                filteredReceipts.map((receipt) => (
                  <tr key={receipt.Receipt_ID} className="hover:bg-slate-50/60 transition-colors">
                    {/* 1. Consignment Ref */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 font-mono">
                        {receipt.Reference_No}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Dispatched: {receipt.Dispatched_Date}
                      </div>
                    </td>

                    {/* 2. Source Facility */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">
                        {receipt.From_Location_Name}
                      </div>
                      <div className="text-[11px] text-slate-500 font-medium">
                        {receipt.From_City}
                      </div>
                    </td>

                    {/* 3. Volume */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">
                        {receipt.Total_Cases} Cases
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {receipt.SKU_Count} {receipt.SKU_Count === 1 ? "SKU" : "SKUs"}
                      </div>
                    </td>

                    {/* 4. Vehicle & Driver */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">
                        {receipt.Vehicle_No}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {receipt.Driver_Name} ({receipt.Driver_Phone})
                      </div>
                    </td>

                    {/* 5. Status Badge */}
                    <td className="py-3 px-4">
                      {receipt.Status === "in_transit" && (
                        <Badge
                          variant="outline"
                          className="bg-amber-50 text-amber-700 border-amber-200 font-medium"
                        >
                          In-Transit
                        </Badge>
                      )}
                      {receipt.Status === "completed" && (
                        <Badge
                          variant="outline"
                          className="bg-emerald-50 text-emerald-700 border-emerald-200 font-medium"
                        >
                          Completed
                        </Badge>
                      )}
                      {receipt.Status === "exception" && (
                        <Badge
                          variant="outline"
                          className="bg-rose-50 text-rose-700 border-rose-200 font-medium"
                        >
                          Exception
                        </Badge>
                      )}
                    </td>

                    {/* 6. Received Date */}
                    <td className="py-3 px-4 text-slate-600 font-medium">
                      {receipt.Received_Date ? (
                        receipt.Received_Date
                      ) : (
                        <span className="text-slate-400 italic">Pending</span>
                      )}
                    </td>

                    {/* 7. Actions */}
                    <td className="py-3 px-4 text-right">
                      {receipt.Status === "in_transit" ? (
                        <Button
                          size="sm"
                          onClick={() => handleOpenGRN(receipt)}
                          className="bg-slate-900 hover:bg-slate-800 text-white text-xs h-8 shadow-xs"
                        >
                          Receive Goods
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setViewingGrnReceipt(receipt)}
                          className="text-xs text-slate-600 hover:text-slate-900 h-8"
                        >
                          View GRN
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      </div>

      {/* Goods Receipt Note Modal (for In-Transit Receiving) */}
      <ReceiveGoodsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        receipt={selectedReceipt}
        onConfirmReceipt={handleConfirmGRN}
      />

      {/* Print-Ready A4 GRN Slide-out Drawer */}
      <Sheet
        isOpen={Boolean(viewingGrnReceipt)}
        onClose={() => setViewingGrnReceipt(null)}
        width="4xl"
        title="Goods Receipt Note"
        description={
          viewingGrnReceipt
            ? `Formal physical receipt for consignment ${viewingGrnReceipt.Reference_No}`
            : undefined
        }
        action={
          <Button
            size="sm"
            onClick={() => window.print()}
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs h-8 gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            Print GRN
          </Button>
        }
      >
        {viewingGrnReceipt && (
          <div className="bg-slate-100/80 p-4 sm:p-6 rounded-xl border border-slate-200 overflow-x-auto print:bg-transparent print:border-none print:p-0 print:overflow-visible">
            <A4GoodsReceiptNote receipt={viewingGrnReceipt} />
          </div>
        )}
      </Sheet>
    </div>
  );
}
