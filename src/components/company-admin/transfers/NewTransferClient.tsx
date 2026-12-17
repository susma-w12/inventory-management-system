"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Download,
  Plus,
  Trash2,
  AlertCircle,
  Search,
  Check,
  ChevronsUpDown,
  PanelRightClose,
  PanelRightOpen,
  Maximize2,
  ZoomIn,
  X,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DateField } from "@/components/ui/date-field";
import type { NewTransferPageData } from "@/lib/company-admin/transfers";
import {
  createDistributorDispatchAction,
  createInternalTransferAction,
} from "@/app/company-admin/transfers/actions";
import {
  A4ChallanLineItem,
  A4DeliveryChallan,
} from "@/components/company-admin/transfers/A4DeliveryChallan";
import { ScaledA4Preview } from "@/components/distributor/sales/ScaledA4Preview";

interface DispatchFormRow {
  id: string;
  variantId: string;
  batchId: string;
  cases: number;
}

interface NewTransferClientProps {
  initialData: NewTransferPageData;
}

export function NewTransferClient({ initialData }: NewTransferClientProps) {
  const router = useRouter();

  const {
    sourceWarehouses,
    destinationWarehouses,
    variants,
    batchesByWarehouseVariant,
    companyInfo,
    suggestedChallanNo,
  } = initialData;

  const getBatches = (warehouseId: string, variantId: string) =>
    batchesByWarehouseVariant[`${warehouseId}::${variantId}`] || [];

  const [challanNumber] = useState(suggestedChallanNo);

  // 1. Dispatch Header State
  const [fromLocationId, setFromLocationId] = useState(
    () => sourceWarehouses[0]?.id || ""
  );
  const [toLocationId, setToLocationId] = useState(
    () => destinationWarehouses[0]?.id || ""
  );
  const [dispatchDate, setDispatchDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  // 2. Transport Details State
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [driverNameAndPhone, setDriverNameAndPhone] = useState("");

  // 3. Product Line Items State
  const [lines, setLines] = useState<DispatchFormRow[]>(() => {
    const initialVariantId = variants[0]?.variantId || "";
    const initialWarehouse = sourceWarehouses[0]?.id || "";
    const batches =
      initialWarehouse && initialVariantId
        ? getBatches(initialWarehouse, initialVariantId)
        : [];
    return [
      {
        id: "row-1",
        variantId: initialVariantId,
        batchId: batches.length > 1 ? "FEFO" : batches[0]?.batchId || "",
        cases: 1,
      },
    ];
  });

  const [openSkuRowId, setOpenSkuRowId] = useState<string | null>(null);
  const [skuSearch, setSkuSearch] = useState("");
  const skuDropdownRef = useRef<HTMLDivElement>(null);

  const [showPreview, setShowPreview] = useState(true);
  const [isEnlargedPreviewOpen, setIsEnlargedPreviewOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        skuDropdownRef.current &&
        !skuDropdownRef.current.contains(event.target as Node)
      ) {
        setOpenSkuRowId(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsEnlargedPreviewOpen(false);
        setOpenSkuRowId(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const filteredVariants = useMemo(() => {
    const q = skuSearch.trim().toLowerCase();
    if (!q) return variants;
    return variants.filter(
      (v) =>
        v.variantName.toLowerCase().includes(q) ||
        v.skuCode.toLowerCase().includes(q)
    );
  }, [skuSearch, variants]);

  const selectedSourceWarehouse = useMemo(
    () => sourceWarehouses.find((l) => l.id === fromLocationId),
    [sourceWarehouses, fromLocationId]
  );

  const selectedDestWarehouse = useMemo(
    () => destinationWarehouses.find((l) => l.id === toLocationId),
    [destinationWarehouses, toLocationId]
  );

  const getVariantPackaging = (variantId: string) => {
    const variant = variants.find((v) => v.variantId === variantId);
    return {
      variant,
      factor: variant?.factorToBase || 24,
      caseUnit: variant?.caseUnit || "Case",
    };
  };

  const handleSourceWarehouseChange = (newWarehouseId: string) => {
    setFromLocationId(newWarehouseId);
    setLines((prev) =>
      prev.map((row) => {
        const batches = getBatches(newWarehouseId, row.variantId);
        const stillExists = batches.some(
          (b) => (b.batchId || "") === row.batchId
        );
        return {
          ...row,
          batchId: stillExists ? row.batchId : batches[0]?.batchId || "",
        };
      })
    );
  };

  const handleAddRow = () => {
    const firstVariantId = variants[0]?.variantId || "";
    const batches =
      fromLocationId && firstVariantId
        ? getBatches(fromLocationId, firstVariantId)
        : [];
    setLines((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}`,
        variantId: firstVariantId,
        batchId: batches.length > 1 ? "FEFO" : batches[0]?.batchId || "",
        cases: 1,
      },
    ]);
  };

  const handleRemoveRow = (rowId: string) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((r) => r.id !== rowId));
  };

  const handleSelectSku = (rowId: string, variantId: string) => {
    const batches = fromLocationId ? getBatches(fromLocationId, variantId) : [];
    setLines((prev) =>
      prev.map((r) =>
        r.id === rowId
          ? {
              ...r,
              variantId,
              batchId: batches.length > 1 ? "FEFO" : batches[0]?.batchId || "",
            }
          : r
      )
    );
    setOpenSkuRowId(null);
    setSkuSearch("");
  };

  const handleBatchChange = (rowId: string, batchId: string) => {
    setLines((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, batchId } : r))
    );
  };

  const handleQtyChange = (rowId: string, rawVal: string) => {
    const parsed = rawVal === "" ? 0 : Math.max(0, parseInt(rawVal, 10) || 0);
    setLines((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, cases: parsed } : r))
    );
  };

  const rowValidations = useMemo(() => {
    return lines.map((row) => {
      const batches =
        fromLocationId && row.variantId
          ? getBatches(fromLocationId, row.variantId)
          : [];
      const isFefo = row.batchId === "FEFO";
      const totalAvailableCases = batches.reduce(
        (sum, b) => sum + b.availableCases,
        0
      );
      const selectedBatch = isFefo
        ? undefined
        : batches.find((b) => (b.batchId || "") === row.batchId) || batches[0];
      const availableCases = isFefo
        ? totalAvailableCases
        : selectedBatch?.availableCases ?? 0;
      const exceedsStock = row.cases > availableCases;
      const invalidQty = row.cases <= 0;
      return {
        rowId: row.id,
        batches,
        isFefo,
        totalAvailableCases,
        selectedBatch,
        availableCases,
        exceedsStock,
        invalidQty,
      };
    });
  }, [lines, fromLocationId, batchesByWarehouseVariant]);

  const totalCases = useMemo(
    () => lines.reduce((sum, l) => sum + (Number(l.cases) || 0), 0),
    [lines]
  );

  const challanItems: A4ChallanLineItem[] = useMemo(() => {
    return lines.map((row) => {
      const { variant, caseUnit } = getVariantPackaging(row.variantId);
      const batches =
        fromLocationId && row.variantId
          ? getBatches(fromLocationId, row.variantId)
          : [];
      const batch =
        row.batchId === "FEFO"
          ? undefined
          : batches.find((b) => (b.batchId || "") === row.batchId) || batches[0];
      return {
        variantId: row.variantId,
        skuCode: variant?.skuCode || "",
        description: variant?.variantName || "Unknown SKU",
        batchCode: row.batchId === "FEFO" ? "FEFO" : batch?.batchCode || "—",
        cases: Number(row.cases) || 0,
        uom: `${caseUnit}s`,
      };
    });
  }, [lines, fromLocationId, variants, batchesByWarehouseVariant]);

  const handleConfirmDispatch = async () => {
    setErrorMsg(null);

    if (!fromLocationId || !toLocationId) {
      setErrorMsg(
        "Please select both a Source Warehouse and Destination Warehouse."
      );
      return;
    }
    if (fromLocationId === toLocationId) {
      setErrorMsg(
        "Source Warehouse and Destination Warehouse must be different."
      );
      return;
    }

    const isDistributorDispatch =
      selectedDestWarehouse?.isDistributorGodown ?? true;

    if (isDistributorDispatch && !vehicleNumber.trim()) {
      setErrorMsg("Please enter the Vehicle Number for transit tracking.");
      return;
    }
    if (isDistributorDispatch && !driverNameAndPhone.trim()) {
      setErrorMsg("Please enter the Driver Name & Phone.");
      return;
    }
    if (lines.length === 0) {
      setErrorMsg("Please add at least one product line item.");
      return;
    }

    const zeroRow = rowValidations.find((v) => v.invalidQty);
    if (zeroRow) {
      setErrorMsg("Every product row must have a quantity greater than zero.");
      return;
    }

    const overStockRow = rowValidations.find((v) => v.exceedsStock);
    if (overStockRow) {
      setErrorMsg(
        `Dispatch quantity cannot exceed Available Stock (${overStockRow.availableCases} Cases in batch ${overStockRow.selectedBatch?.batchCode || "UNBATCHED"}).`
      );
      return;
    }

    setIsSubmitting(true);

    const payloadLines = lines.map((row, idx) => {
      const validation = rowValidations[idx];
      const effectiveBatchId =
        row.batchId === "FEFO"
          ? null
          : row.batchId || validation?.selectedBatch?.batchId || null;
      return {
        variantId: row.variantId,
        batchId: effectiveBatchId || null,
        caseQty: row.cases,
      };
    });

    if (isDistributorDispatch) {
      const [driverNamePart, driverPhonePart] = driverNameAndPhone
        .split("/")
        .map((s) => s.trim());

      const res = await createDistributorDispatchAction({
        challanNumber,
        fromWarehouseId: fromLocationId,
        toWarehouseId: toLocationId,
        dispatchDate,
        vehicleNo: vehicleNumber.trim(),
        driverName: driverNamePart || driverNameAndPhone.trim(),
        driverPhone: driverPhonePart || undefined,
        lines: payloadLines,
      });

      if (!res.success) {
        setErrorMsg(res.error);
        setIsSubmitting(false);
        return;
      }
    } else {
      const internalRef = challanNumber.startsWith("DC-")
        ? challanNumber.replace(/^DC-/, "TRF-")
        : challanNumber;

      const res = await createInternalTransferAction({
        transferNumber: internalRef,
        fromWarehouseId: fromLocationId,
        toWarehouseId: toLocationId,
        transferDate: dispatchDate,
        notes: vehicleNumber.trim()
          ? `Vehicle: ${vehicleNumber.trim()}${driverNameAndPhone.trim() ? ` | Driver: ${driverNameAndPhone.trim()}` : ""}`
          : undefined,
        lines: payloadLines,
      });

      if (!res.success) {
        setErrorMsg(res.error);
        setIsSubmitting(false);
        return;
      }
    }

    router.push("/company-admin/transfers");
    router.refresh();
  };

  return (
    <div className="space-y-4">
      {/* Top Bar Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 no-print">
        <div className="flex items-center gap-3">
          <Link href="/company-admin/transfers">
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-2.5 text-xs text-slate-700 border-slate-200 hover:bg-slate-50"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1" />
              Back to Transfers
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-slate-700" />
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Create Stock Dispatch
              </h1>
            </div>
            <p className="text-[11px] text-slate-500">
              Primary Warehouse Dispatch &bull; Physical Delivery Challan Workbench
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!showPreview && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowPreview(true)}
              className="h-8 px-2.5 text-xs border-slate-200 text-slate-700"
            >
              <PanelRightOpen className="w-3.5 h-3.5 mr-1.5" />
              Show A4 Preview
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="h-8 px-3 text-xs border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Export / Print Challan
          </Button>
        </div>
      </div>

      {/* Main Split-Screen Layout */}
      <div
        className={`grid grid-cols-1 gap-6 items-start ${
          showPreview ? "lg:grid-cols-[1.08fr_0.92fr]" : "max-w-4xl"
        }`}
      >
        {/* LEFT COLUMN: Compact Delivery Challan Form */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-5 no-print">
          {errorMsg && (
            <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* SECTION 1: DISPATCH HEADER */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                1. Dispatch Header
              </h2>
              <span className="text-[11px] font-mono font-semibold text-slate-600">
                Challan: {challanNumber}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">
                  Source Warehouse <span className="text-red-500">*</span>
                </label>
                <select
                  value={fromLocationId}
                  onChange={(e) => handleSourceWarehouseChange(e.target.value)}
                  className="w-full h-7 px-2 py-1 text-[11px] bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
                >
                  {sourceWarehouses.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">
                  Destination (Godown / Depot) <span className="text-red-500">*</span>
                </label>
                <select
                  value={toLocationId}
                  onChange={(e) => setToLocationId(e.target.value)}
                  className="w-full h-7 px-2 py-1 text-[11px] bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
                >
                  {destinationWarehouses.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.isDistributorGodown
                        ? `${loc.organizationName} — ${loc.name} (${loc.code})`
                        : `[Internal] ${loc.name} (${loc.code})`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">
                  Dispatch Date <span className="text-red-500">*</span>
                </label>
                <DateField
                  value={dispatchDate}
                  onChange={setDispatchDate}
                  className="h-7 py-1 px-2 text-[11px] bg-white border-slate-300 rounded-md"
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: TRANSPORT DETAILS */}
          <div className="space-y-2">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                2. Transport Details
              </h2>
              <span className="text-[10px] text-slate-500">
                Highway Fleet &amp; Carrier Info
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">
                  Vehicle Number{" "}
                  {selectedDestWarehouse?.isDistributorGodown && (
                    <span className="text-red-500">*</span>
                  )}
                </label>
                <Input
                  type="text"
                  placeholder="e.g. Ba 2 Kha 4812"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                  className="h-7 py-1 px-2 text-[11px] font-mono uppercase bg-white border-slate-300 rounded-md"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">
                  Driver Name &amp; Phone{" "}
                  {selectedDestWarehouse?.isDistributorGodown && (
                    <span className="text-red-500">*</span>
                  )}
                </label>
                <Input
                  type="text"
                  placeholder="e.g. Hari Bahadur / +977-9841234567"
                  value={driverNameAndPhone}
                  onChange={(e) => setDriverNameAndPhone(e.target.value)}
                  className="h-7 py-1 px-2 text-[11px] bg-white border-slate-300 rounded-md"
                />
              </div>
            </div>
          </div>

          {/* SECTION 3: PRODUCT LINE ITEMS TABLE */}
          <div className="space-y-2">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                3. Product Line Items
              </h2>
              <span className="text-[11px] text-slate-500">
                {lines.length} {lines.length === 1 ? "SKU" : "SKUs"} &bull;{" "}
                <span className="font-semibold text-slate-700">
                  {totalCases} Cases
                </span>
              </span>
            </div>

            <div className="border border-slate-300 rounded-md overflow-visible">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-300 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                    <th className="py-1.5 px-2 border-r border-slate-200">
                      Product SKU
                    </th>
                    <th className="py-1.5 px-2 w-32 border-r border-slate-200">
                      Batch
                    </th>
                    <th className="py-1.5 px-2 w-24 text-right border-r border-slate-200">
                      Available
                    </th>
                    <th className="py-1.5 px-2 w-20 text-right border-r border-slate-200">
                      Qty (Cases)
                    </th>
                    <th className="py-1.5 px-1.5 w-8 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {lines.map((row, idx) => {
                    const validation = rowValidations[idx];
                    const { variant } = getVariantPackaging(row.variantId);
                    const isDropdownOpen = openSkuRowId === row.id;

                    return (
                      <tr key={row.id} className="align-middle">
                        <td className="py-1 px-1.5 border-r border-slate-200 relative">
                          <div
                            ref={isDropdownOpen ? skuDropdownRef : undefined}
                            className="relative"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setOpenSkuRowId(isDropdownOpen ? null : row.id);
                                setSkuSearch("");
                              }}
                              className="w-full h-7 px-2 flex items-center justify-between gap-1 text-left text-[11px] bg-white border border-slate-300 rounded-sm hover:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
                            >
                              <span className="truncate font-medium text-slate-900">
                                {variant
                                  ? `${variant.skuCode} — ${variant.variantName}`
                                  : "Select Product SKU"}
                              </span>
                              <ChevronsUpDown className="w-3 h-3 text-slate-400 shrink-0" />
                            </button>

                            {isDropdownOpen && (
                              <div className="absolute left-0 top-8 z-40 w-80 bg-white border border-slate-300 rounded-md shadow-lg overflow-hidden">
                                <div className="p-1.5 border-b border-slate-200 flex items-center gap-1.5 bg-slate-50">
                                  <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <input
                                    type="text"
                                    autoFocus
                                    value={skuSearch}
                                    onChange={(e) => setSkuSearch(e.target.value)}
                                    placeholder="Search SKU code or name..."
                                    className="w-full text-[11px] bg-transparent focus:outline-none text-slate-900 placeholder:text-slate-400"
                                  />
                                </div>
                                <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                                  {filteredVariants.length === 0 ? (
                                    <div className="p-2.5 text-center text-[11px] text-slate-400">
                                      No matching SKUs found.
                                    </div>
                                  ) : (
                                    filteredVariants.map((v) => {
                                      const isSelected =
                                        v.variantId === row.variantId;
                                      return (
                                        <button
                                          key={v.variantId}
                                          type="button"
                                          onClick={() =>
                                            handleSelectSku(row.id, v.variantId)
                                          }
                                          className={`w-full px-2.5 py-1.5 text-left flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors ${
                                            isSelected ? "bg-slate-50" : ""
                                          }`}
                                        >
                                          <div className="min-w-0">
                                            <div className="text-[11px] font-medium text-slate-900 truncate">
                                              {v.variantName}
                                            </div>
                                            <div className="text-[10px] font-mono text-slate-500">
                                              {v.skuCode}
                                            </div>
                                          </div>
                                          {isSelected && (
                                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                          )}
                                        </button>
                                      );
                                    })
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="py-1 px-1.5 border-r border-slate-200">
                          <select
                            value={row.batchId}
                            onChange={(e) =>
                              handleBatchChange(row.id, e.target.value)
                            }
                            className="w-full h-7 px-1.5 text-[11px] font-mono bg-white border border-slate-300 rounded-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-400"
                          >
                            {validation.batches.length === 0 ? (
                              <option value="">No Stock</option>
                            ) : (
                              <>
                                {validation.batches.length > 1 && (
                                  <option value="FEFO">
                                    FEFO Auto ({validation.totalAvailableCases} Cs)
                                  </option>
                                )}
                                {validation.batches.map((b) => (
                                  <option
                                    key={b.batchId || "unbatched"}
                                    value={b.batchId || ""}
                                  >
                                    {b.batchCode}
                                  </option>
                                ))}
                              </>
                            )}
                          </select>
                        </td>

                        <td className="py-1 px-2 text-right border-r border-slate-200 bg-slate-50/50">
                          <span className="font-mono text-[11px] font-semibold text-slate-700">
                            {validation.availableCases} Cs
                          </span>
                        </td>

                        <td className="py-1 px-1.5 border-r border-slate-200">
                          <Input
                            type="number"
                            min={1}
                            max={validation.availableCases}
                            value={row.cases || ""}
                            onChange={(e) =>
                              handleQtyChange(row.id, e.target.value)
                            }
                            className={`h-7 py-0.5 px-1.5 text-[11px] text-right font-mono rounded-sm ${
                              validation.exceedsStock || validation.invalidQty
                                ? "border-red-400 bg-red-50 text-red-700 focus-visible:ring-red-400"
                                : "border-slate-300 bg-white"
                            }`}
                          />
                          {validation.exceedsStock && (
                            <p className="text-[10px] text-red-600 font-medium mt-0.5 text-right leading-none">
                              Max {validation.availableCases}
                            </p>
                          )}
                        </td>

                        <td className="py-1 px-1 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(row.id)}
                            disabled={lines.length <= 1}
                            className="h-7 w-7 inline-flex items-center justify-center rounded-sm text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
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

            <div className="flex items-center justify-between pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddRow}
                className="h-7 px-2.5 text-[11px] border-slate-300 text-slate-700 hover:bg-slate-50 font-medium"
              >
                <Plus className="w-3 h-3 mr-1" />
                Add Product Row
              </Button>

              <Button
                type="button"
                size="sm"
                disabled={isSubmitting}
                onClick={handleConfirmDispatch}
                className="bg-[#162B4C] hover:bg-[#0F1D33] text-white text-xs h-8 px-4 shadow-xs font-semibold"
              >
                {isSubmitting ? "Dispatching..." : "Confirm & Dispatch"}
              </Button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live A4 Delivery Challan Preview */}
        {showPreview && (
          <div className="space-y-2.5 lg:sticky lg:top-4">
            <div className="flex items-center justify-between px-1 no-print">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Live A4 Delivery Challan
                </span>
                <span className="text-[10px] font-mono font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                  {challanNumber}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
                >
                  <Download className="w-3 h-3 text-slate-500" />
                  Export / Print
                </button>
                <button
                  type="button"
                  onClick={() => setIsEnlargedPreviewOpen(true)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
                  title="Expand full-size A4 preview"
                >
                  <Maximize2 className="w-3 h-3 text-slate-500" />
                  Expand
                </button>
                <button
                  type="button"
                  onClick={() => setShowPreview(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  title="Collapse preview"
                >
                  <PanelRightClose className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div
              onClick={() => setIsEnlargedPreviewOpen(true)}
              className="group relative bg-slate-100/80 border border-slate-200 rounded-xl p-3 sm:p-4 cursor-zoom-in overflow-hidden"
              title="Click to inspect full-size Delivery Challan"
            >
              <div className="hidden group-hover:flex items-center gap-1.5 absolute top-3 right-3 z-10 bg-slate-900/85 text-white text-[10px] font-medium px-2.5 py-1 rounded-full shadow no-print">
                <ZoomIn className="w-3 h-3" />
                Click to Enlarge
              </div>
              <ScaledA4Preview>
                <A4DeliveryChallan
                  challanNumber={challanNumber}
                  dispatchDate={dispatchDate}
                  companyName={companyInfo.name}
                  companyPanVat={companyInfo.panVat}
                  companyAddress={companyInfo.address}
                  sourceWarehouseName={selectedSourceWarehouse?.name || ""}
                  sourceWarehouseCode={selectedSourceWarehouse?.code || ""}
                  sourceWarehouseAddress={
                    selectedSourceWarehouse
                      ? `${selectedSourceWarehouse.address}, ${selectedSourceWarehouse.city}`
                      : ""
                  }
                  consigneeName={
                    selectedDestWarehouse?.organizationName ||
                    selectedDestWarehouse?.name ||
                    ""
                  }
                  consigneeWarehouseName={selectedDestWarehouse?.name || ""}
                  consigneeAddress={
                    selectedDestWarehouse
                      ? `${selectedDestWarehouse.address}, ${selectedDestWarehouse.city}`
                      : ""
                  }
                  consigneeContact={selectedDestWarehouse?.organizationPhone}
                  vehicleNumber={vehicleNumber}
                  driverNameAndPhone={driverNameAndPhone}
                  items={challanItems}
                />
              </ScaledA4Preview>
            </div>
          </div>
        )}
      </div>

      {/* Enlarged Full-Scale Lightbox Overlay */}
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
                  Delivery Challan Preview
                </span>
                <span className="text-[11px] font-mono text-slate-300 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                  {challanNumber}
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
                  onClick={() => window.print()}
                  className="h-7 px-2.5 text-xs bg-white text-slate-900 hover:bg-slate-100 border-0 font-medium"
                >
                  <Download className="w-3.5 h-3.5 mr-1.5" />
                  Print / Save PDF
                </Button>
                <button
                  type="button"
                  onClick={() => setIsEnlargedPreviewOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  title="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div
            className="flex-1 w-full overflow-y-auto px-4 pb-10 pt-2 flex justify-center"
            onClick={() => setIsEnlargedPreviewOpen(false)}
          >
            <div onClick={(e) => e.stopPropagation()}>
              <A4DeliveryChallan
                challanNumber={challanNumber}
                dispatchDate={dispatchDate}
                companyName={companyInfo.name}
                companyPanVat={companyInfo.panVat}
                companyAddress={companyInfo.address}
                sourceWarehouseName={selectedSourceWarehouse?.name || ""}
                sourceWarehouseCode={selectedSourceWarehouse?.code || ""}
                sourceWarehouseAddress={
                  selectedSourceWarehouse
                    ? `${selectedSourceWarehouse.address}, ${selectedSourceWarehouse.city}`
                    : ""
                }
                consigneeName={
                  selectedDestWarehouse?.organizationName ||
                  selectedDestWarehouse?.name ||
                  ""
                }
                consigneeWarehouseName={selectedDestWarehouse?.name || ""}
                consigneeAddress={
                  selectedDestWarehouse
                    ? `${selectedDestWarehouse.address}, ${selectedDestWarehouse.city}`
                    : ""
                }
                consigneeContact={selectedDestWarehouse?.organizationPhone}
                vehicleNumber={vehicleNumber}
                driverNameAndPhone={driverNameAndPhone}
                items={challanItems}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
