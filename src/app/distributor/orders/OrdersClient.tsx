"use client";

import React, { useState, useMemo, useRef, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ShoppingCart,
  Search,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  AlertCircle,
  Download,
  PanelRightClose,
  PanelRightOpen,
  Maximize2,
  X,
  Eye,
  Printer,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/Sheet";
import type { DistributorPrimaryOrderView } from "@/types";
import type { PrintIssuer } from "@/lib/print-issuer";
import { DateField } from "@/components/ui/date-field";
import type {
  DistributorOrdersPageData,
  DistributorPrimaryOrderRecord,
} from "@/lib/distributor/orders";
import {
  createDistributorPurchaseOrderAction,
  cancelDistributorPurchaseOrderAction,
} from "@/app/distributor/orders/actions";
import {
  A4PurchaseOrder,
  A4PurchaseOrderLineItem,
} from "@/components/distributor/orders/A4PurchaseOrder";
import { ScaledA4Preview } from "@/components/distributor/sales/ScaledA4Preview";

interface FormPoLineRow {
  rowId: string;
  variantId: string;
  variantName: string;
  skuCode: string;
  cases: number;
  rateNPR: number;
}

interface OrdersClientProps {
  initialData: DistributorOrdersPageData;
}

export function OrdersClient({ initialData }: OrdersClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const orders = initialData.orders;
  const warehouses = initialData.warehouses;

  // Catalog SKUs from sponsoring company's ACTIVE products & variants
  const skuCatalog = useMemo(() => {
    return initialData.catalog.map((v) => ({
      variantId: v.variantId,
      skuCode: v.skuCode,
      variantName: v.variantName,
      caseFactor: v.caseFactor,
      baseUnit: v.baseUnit,
      caseUnitName: v.caseUnitName,
      ratePerCase: v.pricePerCaseNpr,
      totalGodownCases: 0,
      isLowOrOut: false,
    }));
  }, [initialData.catalog]);

  const nextPoNumber = initialData.suggestedPoNumber;

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const defaultDeliveryIso = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d.toISOString().slice(0, 10);
  }, []);

  // Left Form State
  const [issueDate, setIssueDate] = useState<string>(todayIso);
  const [requiredDeliveryDate, setRequiredDeliveryDate] =
    useState<string>(defaultDeliveryIso);
  const [destinationWarehouseId, setDestinationWarehouseId] = useState<string>(
    warehouses[0]?.id || ""
  );
  const [remarks, setRemarks] = useState<string>("");
  const [lines, setLines] = useState<FormPoLineRow[]>([
    {
      rowId: "po-row-init-1",
      variantId: "",
      variantName: "",
      skuCode: "",
      cases: 1,
      rateNPR: 0,
    },
  ]);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Right Preview & Lightbox State
  const [showPreview, setShowPreview] = useState<boolean>(true);
  const [isEnlargedPreviewOpen, setIsEnlargedPreviewOpen] =
    useState<boolean>(false);

  // History Table State
  const [activeTab, setActiveTab] = useState<
    "all" | "submitted" | "approved" | "dispatched" | "completed"
  >("all");
  const [dateFilter, setDateFilter] = useState<
    "30_days" | "90_days" | "this_year" | "all_time"
  >("all_time");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // View PO Drawer & Print Target State
  const [drawerOrder, setDrawerOrder] =
    useState<DistributorPrimaryOrderView | null>(null);
  const [printTargetOrder, setPrintTargetOrder] =
    useState<DistributorPrimaryOrderView | null>(null);

  const historySectionRef = useRef<HTMLDivElement>(null);

  // Esc key & body scroll lock for enlarged lightbox modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isEnlargedPreviewOpen) {
        setIsEnlargedPreviewOpen(false);
      }
    };
    if (isEnlargedPreviewOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isEnlargedPreviewOpen]);

  // Line Item Handlers
  const handleAddRow = () => {
    setLines((prev) => [
      ...prev,
      {
        rowId: `po-row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        variantId: "",
        variantName: "",
        skuCode: "",
        cases: 1,
        rateNPR: 0,
      },
    ]);
  };

  const handleRemoveRow = (rowId: string) => {
    setLines((prev) => {
      if (prev.length <= 1) {
        return [
          {
            rowId: `po-row-${Date.now()}`,
            variantId: "",
            variantName: "",
            skuCode: "",
            cases: 1,
            rateNPR: 0,
          },
        ];
      }
      return prev.filter((r) => r.rowId !== rowId);
    });
  };

  const handleSelectSku = (rowId: string, variantId: string) => {
    const sku = skuCatalog.find((s) => s.variantId === variantId);
    if (!sku) return;
    setLines((prev) =>
      prev.map((row) =>
        row.rowId === rowId
          ? {
              ...row,
              variantId: sku.variantId,
              variantName: sku.variantName,
              skuCode: sku.skuCode,
              rateNPR: sku.ratePerCase,
              cases: row.cases > 0 ? row.cases : 10,
            }
          : row
      )
    );
  };

  const handleRowChange = (
    rowId: string,
    field: "cases" | "rateNPR",
    value: number
  ) => {
    setLines((prev) =>
      prev.map((row) =>
        row.rowId === rowId ? { ...row, [field]: Math.max(0, value) } : row
      )
    );
  };

  const handleAutoFillLowStock = () => {
    const lowStockSkus = skuCatalog.filter((s) => s.isLowOrOut);
    if (lowStockSkus.length === 0) return;

    const newRows: FormPoLineRow[] = lowStockSkus.map((s, idx) => ({
      rowId: `po-row-auto-${Date.now()}-${idx}`,
      variantId: s.variantId,
      variantName: s.variantName,
      skuCode: s.skuCode,
      cases: 15,
      rateNPR: s.ratePerCase,
    }));
    setLines(newRows);
    setErrorMsg(null);
  };

  // Live Form Totals
  const validFormLines = useMemo(
    () => lines.filter((l) => l.variantId && l.cases > 0),
    [lines]
  );

  const subtotal = useMemo(
    () =>
      validFormLines.reduce(
        (sum, l) => sum + (Number(l.cases) || 0) * (Number(l.rateNPR) || 0),
        0
      ),
    [validFormLines]
  );
  const vatAmount = Math.round(subtotal * 0.13);
  const grandTotal = subtotal + vatAmount;

  // A4 Preview Line Items
  const a4PreviewItems: A4PurchaseOrderLineItem[] = useMemo(() => {
    return validFormLines.map((l) => ({
      variantId: l.variantId,
      variantName: l.variantName,
      skuCode: l.skuCode,
      cases: Number(l.cases) || 0,
      unitPriceNPR: Number(l.rateNPR) || 0,
      lineTotalNPR: (Number(l.cases) || 0) * (Number(l.rateNPR) || 0),
    }));
  }, [validFormLines]);

  const selectedWarehouseLabel = useMemo(() => {
    const found = warehouses.find((w) => w.id === destinationWarehouseId);
    return found ? found.label : "Select Active Godown";
  }, [warehouses, destinationWarehouseId]);

  const poIssuer = useMemo<PrintIssuer>(
    () => ({
      name: initialData.distributorOrg.name,
      panVat: initialData.distributorOrg.panVat,
      address: initialData.distributorOrg.address,
      city: initialData.distributorOrg.city,
      phone: initialData.distributorOrg.phone,
      email: initialData.distributorOrg.email,
      territory: initialData.distributorOrg.territory,
    }),
    [initialData.distributorOrg],
  );

  // Submit Purchase Order
  const handleSubmitPurchaseOrder = () => {
    setErrorMsg(null);

    if (!destinationWarehouseId) {
      setErrorMsg(
        "Please select an active destination godown (create one in Warehouses if none exist)."
      );
      return;
    }

    if (!requiredDeliveryDate) {
      setErrorMsg("Please select a Required Delivery Date.");
      return;
    }

    if (validFormLines.length === 0) {
      setErrorMsg(
        "Please select at least one product SKU with a quantity greater than 0."
      );
      return;
    }

    startTransition(async () => {
      const res = await createDistributorPurchaseOrderAction({
        destinationWarehouseId,
        requestedDate: issueDate,
        expectedDate: requiredDeliveryDate,
        remarks: remarks.trim() || null,
        lines: validFormLines.map((l) => ({
          variantId: l.variantId,
          cases: l.cases,
        })),
      });

      if (!res.ok) {
        setErrorMsg(res.error || "Failed to submit Purchase Order.");
        return;
      }

      setLines([
        {
          rowId: `po-row-${Date.now()}`,
          variantId: "",
          variantName: "",
          skuCode: "",
          cases: 1,
          rateNPR: 0,
        },
      ]);
      setRemarks("");
      setActiveTab("all");
      setCurrentPage(1);

      setToastMessage(
        `Purchase Order ${res.data?.poNumber || ""} submitted to ${initialData.sponsoringCompany.name}.`
      );
      setTimeout(() => setToastMessage(null), 5000);
      router.refresh();
    });
  };

  const handleCancelOrder = (order: DistributorPrimaryOrderRecord) => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await cancelDistributorPurchaseOrderAction(order.orderId);
      if (!res.ok) {
        setErrorMsg(res.error || "Failed to cancel Purchase Order.");
        return;
      }
      setToastMessage(`Purchase Order ${order.orderNumber} cancelled.`);
      setTimeout(() => setToastMessage(null), 5000);
      router.refresh();
    });
  };

  // Print Handler (for either form preview or a specific history row)
  const handlePrintOrder = (order?: DistributorPrimaryOrderView) => {
    if (order) {
      setPrintTargetOrder(order);
      setTimeout(() => {
        window.print();
        setPrintTargetOrder(null);
      }, 80);
    } else {
      setPrintTargetOrder(null);
      window.print();
    }
  };

  // PO History Filtering & Pagination
  const tabCounts = useMemo(() => {
    const dateFiltered = orders.filter((order) => {
      if (dateFilter === "all_time") return true;
      const orderTime = new Date(order.orderDate).getTime();
      const now = new Date(todayIso).getTime();
      const diffDays = (now - orderTime) / (1000 * 60 * 60 * 24);
      if (dateFilter === "30_days" && diffDays > 30) return false;
      if (dateFilter === "90_days" && diffDays > 90) return false;
      if (dateFilter === "this_year") {
        return new Date(order.orderDate).getFullYear() === new Date(todayIso).getFullYear();
      }
      return true;
    });

    return {
      all: dateFiltered.length,
      submitted: dateFiltered.filter((o) => o.status === "submitted").length,
      approved: dateFiltered.filter((o) => o.status === "approved").length,
      dispatched: dateFiltered.filter((o) => o.status === "dispatched").length,
      completed: dateFiltered.filter((o) => o.status === "completed").length,
    };
  }, [orders, dateFilter, todayIso]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (activeTab !== "all" && order.status !== activeTab) return false;

      if (dateFilter !== "all_time") {
        const orderTime = new Date(order.orderDate).getTime();
        const now = new Date(todayIso).getTime();
        const diffDays = (now - orderTime) / (1000 * 60 * 60 * 24);
        if (dateFilter === "30_days" && diffDays > 30) return false;
        if (dateFilter === "90_days" && diffDays > 90) return false;
        if (dateFilter === "this_year") {
          return new Date(order.orderDate).getFullYear() === new Date(todayIso).getFullYear();
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesNo = order.orderNumber.toLowerCase().includes(q);
        const matchesSku = order.items.some(
          (i) =>
            i.variantName.toLowerCase().includes(q) ||
            i.skuCode.toLowerCase().includes(q)
        );
        return matchesNo || matchesSku;
      }
      return true;
    });
  }, [orders, activeTab, dateFilter, searchQuery, todayIso]);

  const totalPages = Math.ceil(filteredOrders.length / pageSize) || 1;
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrders = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredOrders.slice(startIndex, startIndex + pageSize);
  }, [filteredOrders, safePage, pageSize]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "submitted":
        return (
          <Badge
            variant="outline"
            className="bg-amber-50 text-amber-700 border-amber-200 font-medium"
          >
            Submitted
          </Badge>
        );
      case "approved":
        return (
          <Badge
            variant="outline"
            className="bg-blue-50 text-blue-700 border-blue-200 font-medium"
          >
            Approved
          </Badge>
        );
      case "dispatched":
        return (
          <Badge
            variant="outline"
            className="bg-purple-50 text-purple-700 border-purple-200 font-medium"
          >
            In-Transit
          </Badge>
        );
      case "completed":
        return (
          <Badge
            variant="outline"
            className="bg-emerald-50 text-emerald-700 border-emerald-200 font-medium"
          >
            Completed
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl text-xs flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-2 no-print">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold ml-4 p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 1. Page Top Bar Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 no-print">
        <div>
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-slate-700" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Purchase Orders
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Create and submit official replenishment purchase orders to{" "}
            {initialData.sponsoringCompany.name}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!showPreview && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowPreview(true)}
              className="text-xs h-9 px-3 border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs font-medium cursor-pointer"
            >
              <PanelRightOpen className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
              PO Preview
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handlePrintOrder()}
            className="text-xs h-9 px-3.5 border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
            Export
          </Button>
        </div>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2 no-print">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 2. 50/50 Split Screen: Create PO Form (Left) + Live A4 PO Preview (Right) */}
      <div
        className={`grid gap-6 items-start ${
          showPreview ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
        }`}
      >
        {/* LEFT SIDE: Create Purchase Order Form */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-2xs p-5 space-y-6 no-print text-xs">
          {/* Form Header */}
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Create Purchase Order
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Fill replenishment quantities and delivery schedule.
              </p>
            </div>
            <span className="text-[11px] font-mono font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
              {nextPoNumber}
            </span>
          </div>

          {/* Section 1: PO Dates & Reference */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">
                PO Number
              </label>
              <Input
                type="text"
                readOnly
                disabled
                value={nextPoNumber}
                className="h-8 text-xs font-mono font-bold bg-slate-50 text-slate-700 border-slate-200 cursor-not-allowed"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">
                Issue Date
              </label>
              <DateField
                value={issueDate}
                onChange={setIssueDate}
                className="h-8 text-xs bg-white border-slate-200"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">
                Required Delivery Date <span className="text-red-500">*</span>
              </label>
              <DateField
                value={requiredDeliveryDate}
                onChange={setRequiredDeliveryDate}
                className="h-8 text-xs bg-white border-slate-200"
              />
            </div>
          </div>

          {/* Section 2: Supplier & Ship-To Destination */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">
                Supplier (Principal)
              </label>
              <Input
                type="text"
                readOnly
                disabled
                value={initialData.sponsoringCompany.name}
                className="h-8 text-xs font-semibold bg-slate-50 text-slate-800 border-slate-200 cursor-not-allowed"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">
                Ship-To Godown
              </label>
              <select
                value={destinationWarehouseId}
                onChange={(e) => setDestinationWarehouseId(e.target.value)}
                className="w-full h-8 px-2.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900"
              >
                {warehouses.length === 0 ? (
                  <option value="">No active godowns available</option>
                ) : (
                  warehouses.map((wh) => (
                    <option key={wh.id} value={wh.id}>
                      {wh.label}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {/* Section 3: Product Line Items Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Product Line Items
              </h3>
              <button
                type="button"
                onClick={handleAutoFillLowStock}
                className="text-[11px] font-medium text-slate-500 hover:text-slate-900 hover:underline transition-colors cursor-pointer"
              >
                Auto-fill low stock
              </button>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="py-2 px-2.5 min-w-[200px]">Product SKU</th>
                    <th className="py-2 px-2 w-20 text-center">Qty (Cases)</th>
                    <th className="py-2 px-2 w-24 text-right">Rate (NPR)</th>
                    <th className="py-2 px-2.5 w-24 text-right">Amount</th>
                    <th className="py-2 px-2 w-9 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lines.map((row) => {
                    const rowAmount =
                      (Number(row.cases) || 0) * (Number(row.rateNPR) || 0);
                    return (
                      <tr key={row.rowId} className="hover:bg-slate-50/50">
                        <td className="py-2 px-2.5">
                          <select
                            value={row.variantId}
                            onChange={(e) =>
                              handleSelectSku(row.rowId, e.target.value)
                            }
                            className="w-full h-8 px-2 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900"
                          >
                            <option value="">Select Product SKU...</option>
                            {skuCatalog.map((sku) => (
                              <option key={sku.variantId} value={sku.variantId}>
                                {sku.variantName} ({sku.skuCode}) — NPR{" "}
                                {sku.ratePerCase.toLocaleString()}/{sku.caseUnitName}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-2 px-2">
                          <Input
                            type="number"
                            min={1}
                            value={row.cases}
                            onChange={(e) =>
                              handleRowChange(
                                row.rowId,
                                "cases",
                                parseInt(e.target.value, 10) || 0
                              )
                            }
                            className="h-8 text-xs text-center font-mono tabular-nums"
                          />
                        </td>

                        <td className="py-2 px-2">
                          <Input
                            type="number"
                            min={0}
                            readOnly
                            value={row.rateNPR}
                            className="h-8 text-xs text-right font-mono tabular-nums bg-slate-50 text-slate-600"
                          />
                        </td>

                        <td className="py-2 px-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {rowAmount.toLocaleString()}
                        </td>

                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(row.rowId)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                            title="Remove row"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddRow}
              className="text-xs h-8 px-3 border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Product Row
            </Button>
          </div>

          {/* Section 4: Remarks & Totals */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600">
                Remarks / Instructions
              </label>
              <textarea
                rows={4}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="e.g. Deliver before 4:00 PM at Receiving Bay Gate A..."
                className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 placeholder:text-slate-400 resize-none"
              />
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2 shadow-2xs self-end">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600">Subtotal:</span>
                <span className="font-mono font-medium text-slate-900">
                  NPR{" "}
                  {subtotal.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600">VAT (13%):</span>
                <span className="font-mono font-medium text-slate-900">
                  NPR{" "}
                  {vatAmount.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-200">
                <span className="font-bold text-slate-900 text-sm">
                  Grand Total:
                </span>
                <span className="font-mono font-bold text-slate-900 text-base tabular-nums">
                  NPR{" "}
                  {grandTotal.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* Form Bottom Submit CTA */}
          <div className="flex justify-end pt-2">
            <Button
              type="button"
              onClick={handleSubmitPurchaseOrder}
              className="bg-slate-900 hover:bg-slate-800 text-white text-xs h-9 px-5 shadow-xs font-semibold cursor-pointer"
            >
              Submit Purchase Order
            </Button>
          </div>
        </div>

        {/* RIGHT SIDE: Live A4 PURCHASE ORDER Preview */}
        {showPreview && (
          <div className="space-y-3 sticky top-4">
            <div className="flex items-center justify-between no-print">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700 tracking-tight">
                  A4 Purchase Order Preview
                </span>
                <button
                  type="button"
                  onClick={() => setIsEnlargedPreviewOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded border border-slate-200 transition-colors shadow-2xs cursor-pointer"
                  title="Enlarge preview to full size"
                >
                  <Maximize2 className="w-3 h-3 text-slate-500" />
                  <span>Enlarge</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
                title="Collapse preview"
                aria-label="Collapse preview"
              >
                <PanelRightClose className="w-4 h-4" />
              </button>
            </div>

            <div
              className={
                isEnlargedPreviewOpen || printTargetOrder || drawerOrder
                  ? "print:hidden"
                  : ""
              }
            >
              <ScaledA4Preview
                baseWidth={750}
                onClick={() => setIsEnlargedPreviewOpen(true)}
              >
                <A4PurchaseOrder
                  issuer={poIssuer}
                  poNumber={nextPoNumber}
                  issueDate={issueDate}
                  requiredDeliveryDate={requiredDeliveryDate}
                  supplierName={initialData.sponsoringCompany.name}
                  supplierAddress={
                    initialData.sponsoringCompany.address ||
                    initialData.sponsoringCompany.city ||
                    ""
                  }
                  supplierPan={initialData.sponsoringCompany.panVat || ""}
                  destinationWarehouse={selectedWarehouseLabel}
                  statusLabel="Draft"
                  remarks={remarks}
                  items={a4PreviewItems}
                />
              </ScaledA4Preview>
            </div>
          </div>
        )}
      </div>

      {/* 3. Below Split Screen: PO History Table */}
      <div
        ref={historySectionRef}
        className="pt-6 border-t border-slate-200 space-y-5 no-print"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                PO History
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                {orders.length} Orders
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Replenishment purchase orders submitted to{" "}
              {initialData.sponsoringCompany.name}.
            </p>
          </div>
        </div>

        {/* Status Tabs, Date Filter & Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-medium text-slate-600 w-fit overflow-x-auto">
            {(
              [
                { key: "all", label: `All (${tabCounts.all})` },
                { key: "submitted", label: `Submitted (${tabCounts.submitted})` },
                { key: "approved", label: `Approved (${tabCounts.approved})` },
                {
                  key: "dispatched",
                  label: `In-Transit (${tabCounts.dispatched})`,
                },
                { key: "completed", label: `Completed (${tabCounts.completed})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.key
                    ? "bg-white text-slate-900 font-semibold shadow-2xs"
                    : "hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(
                  e.target.value as
                    | "30_days"
                    | "90_days"
                    | "this_year"
                    | "all_time"
                );
                setCurrentPage(1);
              }}
              className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-xl text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-slate-400 shadow-2xs cursor-pointer"
            >
              <option value="all_time">All Time</option>
              <option value="30_days">Last 30 Days</option>
              <option value="90_days">Last 90 Days</option>
              <option value="this_year">This Year</option>
            </select>

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search PO number or SKU..."
                className="pl-9 text-xs h-9 bg-white border-slate-200 rounded-xl"
              />
            </div>
          </div>
        </div>

        {/* History Table */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold text-slate-600">
                  <th className="py-3 px-4 min-w-[140px]">PO Number</th>
                  <th className="py-3 px-4 min-w-[115px]">Issue Date</th>
                  <th className="py-3 px-4 min-w-[115px]">Required Date</th>
                  <th className="py-3 px-4 min-w-[110px] text-right">
                    Total Cases
                  </th>
                  <th className="py-3 px-4 min-w-[140px] text-right">
                    Total Value (NPR)
                  </th>
                  <th className="py-3 px-4 min-w-[115px] text-center">
                    Status
                  </th>
                  <th className="py-3 px-4 min-w-[160px] text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedOrders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-12 text-center text-slate-400"
                    >
                      No purchase orders match this filter.
                    </td>
                  </tr>
                ) : (
                  paginatedOrders.map((order) => {
                    const casesSum = order.items.reduce(
                      (s, i) => s + (i.cases || 0),
                      0
                    );
                    const subSum = order.items.reduce(
                      (s, i) => s + (i.cases || 0) * (i.unitPriceNPR || 0),
                      0
                    );
                    const totalWithVat =
                      order.orderValueNPR > subSum
                        ? order.orderValueNPR
                        : Math.round(subSum * 1.13);

                    return (
                      <tr
                        key={order.orderId}
                        className="hover:bg-slate-50/60 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                          {order.orderNumber}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600">
                          {order.orderDate}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-700">
                          {order.requiredDeliveryDate || "—"}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-slate-900 tabular-nums">
                          {casesSum} Cases
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          NPR {totalWithVat.toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {getStatusBadge(order.status)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setDrawerOrder(order)}
                              className="h-7 px-2.5 text-[11px] border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              <Eye className="w-3 h-3 mr-1 text-slate-500" />
                              View PO
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => handlePrintOrder(order)}
                              className="h-7 px-2.5 text-[11px] text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              <Printer className="w-3 h-3 mr-1" />
                              Print
                            </Button>
                            {order.rawStatus === "SUBMITTED" && (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                disabled={isPending}
                                onClick={() => handleCancelOrder(order)}
                                className="h-7 px-2 text-[11px] text-rose-600 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                              >
                                Cancel
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500">
              <span>
                Page {safePage} of {totalPages} ({filteredOrders.length} orders)
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="h-7 px-2 text-xs"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="h-7 px-2 text-xs"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. Enlarged Lightbox Modal for Live Preview */}
      {isEnlargedPreviewOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center animate-in fade-in duration-200"
          onClick={() => setIsEnlargedPreviewOpen(false)}
        >
          <div
            className="w-full max-w-[790px] shrink-0 pt-3 pb-2 px-4 flex items-center justify-between no-print"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between w-full bg-slate-900/95 text-white px-4 py-2.5 rounded-xl shadow-xl backdrop-blur-md border border-slate-700/60">
              <div className="flex items-center gap-2.5">
                <span className="font-semibold text-xs tracking-tight text-white">
                  Purchase Order Preview
                </span>
                <span className="text-[11px] font-mono text-slate-300 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                  {nextPoNumber}
                </span>
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  &bull; 100% Full Scale (Click outside or Esc to close)
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handlePrintOrder()}
                  className="text-xs h-7 px-3 bg-slate-800 hover:bg-slate-700 text-white border-slate-600 shadow-none font-medium cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 mr-1.5 text-slate-300" />
                  Export
                </Button>
                <button
                  type="button"
                  onClick={() => setIsEnlargedPreviewOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Close full view"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div
            className="w-full flex-1 overflow-y-auto px-4 py-2 flex justify-center items-start"
            onClick={() => setIsEnlargedPreviewOpen(false)}
          >
            <div
              className="shadow-2xl rounded-xs ring-1 ring-black/10 my-2 pb-10"
              onClick={(e) => e.stopPropagation()}
            >
              <A4PurchaseOrder
                  issuer={poIssuer}
                poNumber={nextPoNumber}
                issueDate={issueDate}
                requiredDeliveryDate={requiredDeliveryDate}
                supplierName={initialData.sponsoringCompany.name}
                supplierAddress={
                  initialData.sponsoringCompany.address ||
                  initialData.sponsoringCompany.city ||
                  ""
                }
                supplierPan={initialData.sponsoringCompany.panVat || ""}
                destinationWarehouse={selectedWarehouseLabel}
                statusLabel="Draft"
                remarks={remarks}
                items={a4PreviewItems}
              />
            </div>
          </div>
        </div>
      )}

      {/* 5. Slide-out Drawer for Viewing Historical PO (Read-only A4 Preview) */}
      <Sheet
        isOpen={Boolean(drawerOrder)}
        onClose={() => setDrawerOrder(null)}
        width="2xl"
        title={
          drawerOrder ? (
            <div className="flex items-center gap-2.5">
              <span className="font-mono font-bold text-slate-900">
                {drawerOrder.orderNumber}
              </span>
              {getStatusBadge(drawerOrder.status)}
            </div>
          ) : (
            "Purchase Order"
          )
        }
        description={
          drawerOrder
            ? `Issued ${drawerOrder.orderDate} • Required Delivery: ${
                drawerOrder.requiredDeliveryDate || "Standard"
              }`
            : undefined
        }
        action={
          drawerOrder && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handlePrintOrder(drawerOrder)}
              className="h-8 px-3 text-xs border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 mr-1.5" />
              Print PO
            </Button>
          )
        }
      >
        {drawerOrder && (
          <div className="no-print">
            <ScaledA4Preview baseWidth={750}>
              <A4PurchaseOrder
                  issuer={poIssuer}
                poNumber={drawerOrder.orderNumber}
                issueDate={drawerOrder.orderDate}
                requiredDeliveryDate={
                  drawerOrder.requiredDeliveryDate || "Standard"
                }
                supplierName={initialData.sponsoringCompany.name}
                supplierAddress={
                  initialData.sponsoringCompany.address ||
                  initialData.sponsoringCompany.city ||
                  ""
                }
                supplierPan={initialData.sponsoringCompany.panVat || ""}
                destinationWarehouse={
                  drawerOrder.destinationWarehouse || selectedWarehouseLabel
                }
                statusLabel={
                  drawerOrder.status.charAt(0).toUpperCase() +
                  drawerOrder.status.slice(1)
                }
                remarks={drawerOrder.remarks}
                items={drawerOrder.items.map((i) => ({
                  variantId: i.variantId,
                  variantName: i.variantName,
                  skuCode: i.skuCode,
                  cases: i.cases,
                  unitPriceNPR: i.unitPriceNPR,
                  lineTotalNPR: i.cases * i.unitPriceNPR,
                }))}
              />
            </ScaledA4Preview>
          </div>
        )}
      </Sheet>

      {/* 6. Hidden Print Container when printing a specific History Row or when Preview is collapsed */}
      {(printTargetOrder || (!showPreview && !isEnlargedPreviewOpen)) && (
        <div className="hidden print:block">
          {printTargetOrder ? (
            <A4PurchaseOrder
                  issuer={poIssuer}
              poNumber={printTargetOrder.orderNumber}
              issueDate={printTargetOrder.orderDate}
              requiredDeliveryDate={
                printTargetOrder.requiredDeliveryDate || "Standard"
              }
              supplierName={initialData.sponsoringCompany.name}
              supplierAddress={
                initialData.sponsoringCompany.address ||
                initialData.sponsoringCompany.city ||
                ""
              }
              supplierPan={initialData.sponsoringCompany.panVat || ""}
              destinationWarehouse={
                printTargetOrder.destinationWarehouse || selectedWarehouseLabel
              }
              statusLabel={
                printTargetOrder.status.charAt(0).toUpperCase() +
                printTargetOrder.status.slice(1)
              }
              remarks={printTargetOrder.remarks}
              items={printTargetOrder.items.map((i) => ({
                variantId: i.variantId,
                variantName: i.variantName,
                skuCode: i.skuCode,
                cases: i.cases,
                unitPriceNPR: i.unitPriceNPR,
                lineTotalNPR: i.cases * i.unitPriceNPR,
              }))}
            />
          ) : (
            <A4PurchaseOrder
                  issuer={poIssuer}
              poNumber={nextPoNumber}
              issueDate={issueDate}
              requiredDeliveryDate={requiredDeliveryDate}
              supplierName={initialData.sponsoringCompany.name}
              supplierAddress={
                initialData.sponsoringCompany.address ||
                initialData.sponsoringCompany.city ||
                ""
              }
              supplierPan={initialData.sponsoringCompany.panVat || ""}
              destinationWarehouse={selectedWarehouseLabel}
              statusLabel="Draft"
              remarks={remarks}
              items={a4PreviewItems}
            />
          )}
        </div>
      )}
    </div>
  );
}
